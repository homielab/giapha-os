'use client'

import { SearchIcon } from '@homielab/vui-react/icons'
import { Input } from '@homielab/vui-react/input'
import { Tag } from '@homielab/vui-react/tag'
import { AnimatePresence, m } from 'framer-motion'
import { useEffect, useId, useMemo, useRef, useState } from 'react'

import { PersonNode } from '@/components/kinship/kinshipTypes'
import PersonAvatar from '@/components/kinship/PersonAvatar'
import { useI18n } from '@/lib/i18n/useI18n'
import {
  filterPickerPersons,
  isImeComposing,
  pickerKeyNavigation
} from '@/utils/pickerNavigation'
import { getAvatarBg } from '@/utils/styleHelpers'

interface KinshipPersonSelectorProps {
  label: string
  selected: PersonNode | null
  onSelect: (p: PersonNode) => void
  persons: PersonNode[]
  disabledId?: string
}

export default function KinshipPersonSelector({
  label,
  selected,
  onSelect,
  persons,
  disabledId
}: KinshipPersonSelectorProps) {
  const { t } = useI18n()
  const [search, setSearch] = useState('')
  const [open, setOpen] = useState(false)

  const [active, setActive] = useState(0)
  const listId = useId()
  const buttonRef = useRef<HTMLButtonElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const filtered = useMemo(
    () => filterPickerPersons(persons, search, disabledId),
    [persons, disabledId, search]
  )

  useEffect(() => {
    if (open) inputRef.current?.focus()
  }, [open])

  const optionId = (i: number) => `${listId}-opt-${i}`

  const close = (restoreFocus = true) => {
    setOpen(false)
    setSearch('')
    setActive(0)
    if (restoreFocus) buttonRef.current?.focus()
  }

  const choose = (p: PersonNode) => {
    onSelect(p)
    close()
  }

  const onInputKeyDown = (e: React.KeyboardEvent) => {
    if (isImeComposing(e)) return
    const result = pickerKeyNavigation(e.key, active, filtered.length)
    if (!result.handled) return
    e.preventDefault()
    setActive(Math.max(result.active, 0))
    if (result.action === 'close') close()
    else if (result.action === 'select') choose(filtered[result.active])
  }

  return (
    <div className='relative w-full min-w-0 flex-1'>
      <p className='vui-label mb-2'>{label}</p>
      <button
        ref={buttonRef}
        type='button'
        aria-haspopup='listbox'
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-label={`${label}: ${selected ? selected.full_name : t('selectMember')}`}
        onClick={() => (open ? close(false) : setOpen(true))}
        className={`vui-input flex w-full items-center gap-3 py-2 text-left text-sm ${
          selected ? '' : 'text-ink-muted'
        }`}>
        <PersonAvatar
          person={selected}
          large
          bgClassName={
            selected ? getAvatarBg(selected.gender) : 'bg-fill text-ink-muted'
          }
        />

        <span className='truncate font-medium'>
          {selected ? selected.full_name : t('selectMember')}
        </span>
        {selected?.birth_year && (
          <span className='shrink-0 text-sm text-ink-muted'>
            ({selected.birth_year})
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <m.div
            initial={{ opacity: 0, y: 6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.97 }}
            transition={{ duration: 0.15 }}
            onBlur={(e) => {
              if (!e.currentTarget.parentElement?.contains(e.relatedTarget))
                close(false)
            }}
            className='vui-menu absolute top-full right-0 left-0 z-50 mt-2 overflow-hidden p-0'>
            <div className='border-b border-line p-3'>
              <div className='relative'>
                <SearchIcon
                  className='absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-muted'
                  aria-hidden='true'
                />
                <Input
                  ref={inputRef}
                  type='text'
                  role='combobox'
                  aria-expanded='true'
                  aria-controls={listId}
                  aria-autocomplete='list'
                  aria-activedescendant={
                    filtered.length > 0 ? optionId(active) : undefined
                  }
                  label={t('searchName')}
                  onKeyDown={onInputKeyDown}
                  placeholder={t('searchName')}
                  className='pl-9 text-sm'
                  fieldClassName='[&>label]:sr-only'
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value)
                    setActive(0)
                  }}
                />
              </div>
            </div>
            <ul
              id={listId}
              role='listbox'
              aria-label={label}
              className='max-h-52 overflow-y-auto p-1'>
              {filtered.map((p, i) => (
                <li
                  key={p.id}
                  id={optionId(i)}
                  role='option'
                  aria-selected={i === active}
                  onMouseEnter={() => setActive(i)}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => choose(p)}
                  data-highlighted={i === active || undefined}
                  className='vui-menu-item gap-3 py-1.5'>
                  <PersonAvatar
                    person={p}
                    bgClassName={getAvatarBg(p.gender)}
                  />

                  <span className='truncate text-sm font-medium text-ink'>
                    {p.full_name}
                  </span>
                  {p.birth_year && (
                    <span className='ml-auto shrink-0 text-sm text-ink-muted'>
                      {p.birth_year}
                    </span>
                  )}
                  {p.generation != null && (
                    <Tag className='shrink-0'>
                      {t('generationLabel', { generation: p.generation })}
                    </Tag>
                  )}
                </li>
              ))}
            </ul>
            <p
              role='status'
              aria-live='polite'
              className={
                filtered.length === 0
                  ? 'py-6 text-center text-sm text-ink-muted'
                  : 'sr-only'
              }>
              {filtered.length === 0
                ? t('noSearchResults')
                : t('pickerResultsCount', { count: filtered.length })}
            </p>
          </m.div>
        )}
      </AnimatePresence>
    </div>
  )
}
