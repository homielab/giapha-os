'use client'

import {
  CornerDownLeftIcon,
  SearchIcon,
  XIcon
} from '@homielab/vui-react/icons'
import { Skeleton } from '@homielab/vui-react/skeleton'
import { m } from 'framer-motion'
import { useRouter } from 'next/navigation'
import { Fragment, useEffect, useId, useMemo, useState } from 'react'

import {
  adminLinks,
  SEARCH_LINKS,
  type DashboardLink
} from '@/components/layout/dashboardLinks'
import { useUser } from '@/components/layout/UserProvider'
import DefaultAvatar from '@/components/member/DefaultAvatar'
import { highlightMatch } from '@/core/members/highlightMatch'
import {
  formatLifeYears,
  GLOBAL_SEARCH_FIELDS,
  rankMembers,
  searchStatusKey,
  type SearchableMember
} from '@/core/members/memberSearch'
import { normalizeSearchText } from '@/core/members/search'
import { useModalA11y } from '@/hooks/useModalA11y'
import { useAppConfig } from '@/lib/data/AppConfigProvider'
import { useConnector } from '@/lib/data/ConnectorProvider'
import { useI18n } from '@/lib/i18n/useI18n'
import { personsRepository } from '@/repositories'
import { memberHref } from '@/utils/memberLinks'
import { memberSearchCache } from '@/utils/memberSearchCache'
import { isImeComposing } from '@/utils/pickerNavigation'
import { readRecentMembers, rememberMember } from '@/utils/recentMembers'

/** A row the arrow keys can reach. */
type Option =
  | { kind: 'member'; key: string; href: string; member: SearchableMember }
  | { kind: 'page'; key: string; href: string; link: DashboardLink }

interface Group {
  label: string
  options: Option[]
}

const memberOption = (member: SearchableMember): Option => ({
  kind: 'member',
  key: member.id,
  href: memberHref(member.id),
  member
})

const pageOption = (link: DashboardLink): Option => ({
  kind: 'page',
  key: link.href,
  href: link.href,
  link
})

/** Mounted while the search is open; unmount it (inside AnimatePresence) to close. */
export default function MemberSearchDialog({
  onClose
}: {
  onClose: () => void
}) {
  const { t } = useI18n()
  const { isAdmin } = useUser()
  const config = useAppConfig()
  const { gateway } = useConnector()
  const router = useRouter()
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const [members, setMembers] = useState<SearchableMember[] | null>(
    memberSearchCache.get()
  )
  const [recentIds] = useState(readRecentMembers)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const listId = useId()
  const dialogRef = useModalA11y(onClose)

  useEffect(() => {
    // Stale-while-revalidate: the list already on screen stays while it is
    // reloaded in the background when older than the TTL (or cleared by an edit).
    const cached = memberSearchCache.get()
    if (cached && memberSearchCache.isFresh()) return
    let cancelled = false
    personsRepository(gateway)
      .listByName(GLOBAL_SEARCH_FIELDS)
      .then(
        (data) => {
          if (cancelled) return
          memberSearchCache.set(data)
          setMembers(data)
        },
        (error: unknown) => {
          // A failed background reload keeps the old list on screen.
          if (cancelled || cached) return
          setLoadError(error instanceof Error ? error.message : String(error))
        }
      )
    return () => {
      cancelled = true
    }
  }, [gateway, reloadKey])

  const typed = query.trim()
  const results = useMemo(
    () => (members && typed ? rankMembers(typed, members) : []),
    [members, typed]
  )

  const groups: Group[] = []
  if (typed) {
    const q = normalizeSearchText(typed)
    const pages = (
      isAdmin ? [...SEARCH_LINKS, ...adminLinks(config)] : SEARCH_LINKS
    ).filter((link) =>
      ` ${normalizeSearchText(t(link.labelKey))}`.includes(` ${q}`)
    )
    groups.push(
      {
        label: t('searchGroupMembers'),
        options: results.map((r) => memberOption(r.member))
      },
      { label: t('searchGroupPages'), options: pages.map(pageOption) }
    )
  } else {
    const byId = new Map(members?.map((member) => [member.id, member]))
    groups.push(
      {
        label: t('searchGroupRecent'),
        options: recentIds.flatMap((id) => {
          const member = byId.get(id)
          return member ? [memberOption(member)] : []
        })
      },
      { label: t('searchGroupPages'), options: SEARCH_LINKS.map(pageOption) }
    )
  }
  const visibleGroups = groups.filter((group) => group.options.length > 0)
  const options = visibleGroups.flatMap((group) => group.options)
  // The list can shrink under the highlight when a background reload lands.
  const activeIndex = Math.min(active, options.length - 1)

  const optionId = (i: number) => `${listId}-opt-${i}`

  const moveTo = (i: number) => {
    setActive(i)
    document.getElementById(optionId(i))?.scrollIntoView({ block: 'nearest' })
  }

  const go = (option: Option) => {
    if (option.kind === 'member') rememberMember(option.member.id)
    onClose()
    router.push(option.href)
  }

  const onInputKeyDown = (e: React.KeyboardEvent) => {
    if (isImeComposing(e) || options.length === 0) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      moveTo((activeIndex + 1) % options.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      moveTo((activeIndex - 1 + options.length) % options.length)
    } else if (e.key === 'Enter') {
      e.preventDefault()
      go(options[activeIndex])
    }
  }

  const loading = !members && !loadError
  let status = ''
  if (typed && !loadError) {
    const s = searchStatusKey(loading, results.length)
    status = 'count' in s ? t(s.key, { count: s.count }) : t(s.key)
  }
  const nothingFound = Boolean(typed) && members && options.length === 0

  return (
    <m.dialog
      ref={dialogRef}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.15 }}
      aria-label={t('globalSearchTitle')}
      className='items-start justify-center bg-scrim/60 p-4 pt-[min(12vh,6rem)] outline-none open:flex'
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}>
      <m.div
        initial={{ y: -16, scale: 0.97 }}
        animate={{ y: 0, scale: 1 }}
        exit={{ y: -8, scale: 0.98 }}
        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
        className='vui-dialog vui-command flex max-h-[min(36rem,75dvh)] w-full max-w-xl flex-col'>
        <div className='vui-command-search'>
          <SearchIcon className='vui-command-icon size-5' aria-hidden='true' />
          <input
            data-autofocus
            type='text'
            role='combobox'
            autoComplete='off'
            spellCheck={false}
            enterKeyHint='go'
            aria-expanded={options.length > 0}
            aria-controls={listId}
            aria-autocomplete='list'
            aria-activedescendant={
              options.length > 0 ? optionId(activeIndex) : undefined
            }
            aria-label={t('globalSearchTitle')}
            placeholder={t('globalSearchPlaceholder')}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              moveTo(0)
            }}
            onKeyDown={onInputKeyDown}
            className='vui-command-input'
          />
          <button
            type='button'
            className='vui-btn -mr-2 text-ink-muted'
            data-variant='quiet'
            data-size='sm'
            data-icon
            aria-label={query ? t('clearSearch') : t('close')}
            title={query ? t('clearSearch') : t('close')}
            onClick={(e) => {
              if (!query) return onClose()
              setQuery('')
              setActive(0)
              e.currentTarget.parentElement?.querySelector('input')?.focus()
            }}>
            <XIcon className='size-4' aria-hidden='true' />
          </button>
        </div>

        <div
          id={listId}
          role='listbox'
          aria-label={t('globalSearchTitle')}
          aria-busy={loading}
          className='vui-command-list'>
          {loading && typed && (
            <div className='space-y-3 p-2'>
              {[0, 1, 2].map((i) => (
                <div key={i} className='flex items-center gap-3'>
                  <Skeleton shape='circle' width={36} height={36} />
                  <Skeleton shape='text' width='45%' />
                </div>
              ))}
            </div>
          )}
          {visibleGroups.map((group, groupIndex) => {
            const offset = visibleGroups
              .slice(0, groupIndex)
              .reduce((sum, g) => sum + g.options.length, 0)
            const labelId = `${listId}-group-${groupIndex}`
            return (
              <div key={group.label} role='group' aria-labelledby={labelId}>
                <div id={labelId} className='vui-menu-label'>
                  {group.label}
                </div>
                {group.options.map((option, i) => {
                  const index = offset + i
                  const isActive = index === activeIndex
                  return (
                    <m.div
                      key={option.key}
                      id={optionId(index)}
                      role='option'
                      aria-selected={isActive}
                      data-highlighted={isActive || undefined}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.18,
                        delay: Math.min(index, 8) * 0.02
                      }}
                      onMouseMove={() => {
                        if (!isActive) setActive(index)
                      }}
                      onClick={() => go(option)}
                      className='vui-menu-item vui-command-item py-1.5'>
                      {option.kind === 'member' ? (
                        <MemberRow member={option.member} query={typed} />
                      ) : (
                        <>
                          <span className='flex size-9 shrink-0 items-center justify-center rounded-md bg-primary-soft text-primary'>
                            <option.link.icon
                              className='size-4'
                              aria-hidden='true'
                            />
                          </span>
                          <span className='min-w-0 flex-1 truncate font-medium'>
                            {t(option.link.labelKey)}
                          </span>
                        </>
                      )}
                      <CornerDownLeftIcon
                        aria-hidden='true'
                        className={`size-4 shrink-0 text-ink-muted transition-opacity ${isActive ? 'opacity-100' : 'opacity-0'}`}
                      />
                    </m.div>
                  )
                })}
              </div>
            )
          })}
        </div>

        {nothingFound && (
          <m.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className='px-6 py-8 text-center'
            aria-hidden='true'>
            <p className='font-medium text-ink'>{t('globalSearchNoResults')}</p>
            <p className='mt-1 text-sm text-ink-muted'>
              {t('searchNoResultsHint')}
            </p>
          </m.div>
        )}
        {loadError && (
          <p role='alert' className='px-4 py-3 text-sm text-danger'>
            {t('globalSearchLoadError', { error: loadError })}{' '}
            <button
              type='button'
              className='vui-link'
              onClick={() => {
                setLoadError(null)
                setReloadKey((k) => k + 1)
              }}>
              {t('tryAgain')}
            </button>
          </p>
        )}

        {/* Phones have no key hints: without a status the bar would be empty */}
        <div
          className={`vui-command-hints items-center justify-between ${status && !nothingFound ? '' : 'max-sm:sr-only'}`}>
          <span
            role='status'
            aria-live='polite'
            className={nothingFound ? 'sr-only' : undefined}>
            {status}
          </span>
          <span
            aria-hidden='true'
            className='ml-auto hidden items-center gap-4 sm:flex'>
            <span>
              <kbd className='vui-kbd'>↑</kbd>
              <kbd className='vui-kbd'>↓</kbd> {t('searchHintMove')}
            </span>
            <span>
              <kbd className='vui-kbd'>Enter</kbd> {t('searchHintOpen')}
            </span>
            <span>
              <kbd className='vui-kbd'>Esc</kbd> {t('close')}
            </span>
          </span>
        </div>
      </m.div>
    </m.dialog>
  )
}

function MemberRow({
  member,
  query
}: {
  member: SearchableMember
  query: string
}) {
  const { t } = useI18n()
  const years = formatLifeYears(member)
  const details = [
    member.generation != null
      ? t('generationLabel', { generation: member.generation })
      : null,
    years || null
  ].filter(Boolean)
  return (
    <>
      <span className='size-9 shrink-0 overflow-hidden rounded-full'>
        <DefaultAvatar gender={member.gender} size={36} />
      </span>
      <span className='min-w-0 flex-1'>
        <span className='block truncate font-medium'>
          <Highlighted text={member.full_name} query={query} />
          {member.other_names && (
            <span className='font-normal text-ink-muted'>
              {' · '}
              <Highlighted text={member.other_names} query={query} />
            </span>
          )}
        </span>
        {details.length > 0 && (
          <span className='block truncate text-sm text-ink-muted tabular-nums'>
            {details.join(' · ')}
          </span>
        )}
      </span>
    </>
  )
}

function Highlighted({ text, query }: { text: string; query: string }) {
  if (!query) return text
  return highlightMatch(text, query).map((part, i) =>
    part.match ? (
      <mark
        key={i}
        className='bg-transparent font-semibold text-primary underline decoration-2 underline-offset-4'>
        {part.text}
      </mark>
    ) : (
      <Fragment key={i}>{part.text}</Fragment>
    )
  )
}
