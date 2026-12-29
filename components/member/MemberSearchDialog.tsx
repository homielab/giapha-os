'use client'

import { Button } from '@homielab/vui-react/button'
import { Dialog, DialogContent } from '@homielab/vui-react/dialog'
import {
  CornerDownLeftIcon,
  SearchIcon,
  XIcon
} from '@homielab/vui-react/icons'
import { Kbd } from '@homielab/vui-react/kbd'
import { Link } from '@homielab/vui-react/link'
import { Skeleton } from '@homielab/vui-react/skeleton'
import { m } from 'framer-motion'
import { useRouter } from 'next/navigation'
import {
  Fragment,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type RefObject
} from 'react'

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
import { useDialogClose } from '@/hooks/useDialogClose'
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

export default function MemberSearchDialog({
  open,
  onClose
}: {
  open: boolean
  onClose: () => void
}) {
  const { t } = useI18n()
  const inputRef = useRef<HTMLInputElement>(null)
  const onOpenChange = useDialogClose(open, onClose)
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        closeLabel={null}
        initialFocus={inputRef}
        aria-label={t('globalSearchTitle')}
        className='vui-command max-h-[min(36rem,75dvh)]'>
        <MemberSearch inputRef={inputRef} onClose={onClose} />
      </DialogContent>
    </Dialog>
  )
}

/** Mounted while the dialog is open, so every search starts empty. */
function MemberSearch({
  inputRef,
  onClose
}: {
  inputRef: RefObject<HTMLInputElement | null>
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
    <>
      <div className='vui-command-search'>
        <SearchIcon className='vui-command-icon size-5' aria-hidden='true' />
        <input
          ref={inputRef}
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
        <Button
          variant='quiet'
          size='sm'
          className='-mr-2 text-ink-muted'
          icon={<XIcon className='block size-4' />}
          aria-label={query ? t('clearSearch') : t('close')}
          title={query ? t('clearSearch') : t('close')}
          onClick={() => {
            if (!query) return onClose()
            setQuery('')
            setActive(0)
            inputRef.current?.focus()
          }}
        />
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
          <Link
            render={<button type='button' />}
            onClick={() => {
              setLoadError(null)
              setReloadKey((k) => k + 1)
            }}>
            {t('tryAgain')}
          </Link>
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
            <Kbd>↑</Kbd>
            <Kbd>↓</Kbd> {t('searchHintMove')}
          </span>
          <span>
            <Kbd>Enter</Kbd> {t('searchHintOpen')}
          </span>
          <span>
            <Kbd>Esc</Kbd> {t('close')}
          </span>
        </span>
      </div>
    </>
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
