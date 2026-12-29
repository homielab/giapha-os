'use client'

import type { IconProps } from '@homielab/vui-react/icon'
import {
  CheckIcon,
  ChevronDownIcon,
  DatabaseIcon,
  SearchIcon
} from '@homielab/vui-react/icons'
import { m } from 'framer-motion'
import Image from 'next/image'
import { useEffect, useId, useRef, useState, type ComponentType } from 'react'

import DefaultAvatar from '@/components/member/DefaultAvatar'
import { FemaleIcon, MaleIcon } from '@/components/member/GenderIcons'
import { useAvatarUrl } from '@/context/AvatarUrlContext'
import { Person } from '@/core/types'
import { useI18n } from '@/lib/i18n/useI18n'
import { isImeComposing, pickerKeyNavigation } from '@/utils/pickerNavigation'
import { getAvatarBg } from '@/utils/styleHelpers'

const getGenderStyle = (gender: string) => {
  if (gender === 'male') return 'bg-info-soft text-info'
  if (gender === 'female') return 'bg-highlight-soft text-highlight'
  return 'bg-fill text-ink-muted'
}

export function PersonAvatarBadge({
  person,
  bgClassName,
  fallback
}: {
  person: Person
  bgClassName: string
  fallback: React.ReactNode
}) {
  const { t } = useI18n()
  const avatarUrl = useAvatarUrl()
  const url = avatarUrl(person.avatar_url)
  return (
    <div className='relative shrink-0'>
      <div
        className={`flex size-8 items-center justify-center overflow-hidden rounded-full text-sm font-medium ring-1 ring-raised ${bgClassName}`}>
        {url ? (
          <Image
            unoptimized
            src={url}
            alt=''
            width={32}
            height={32}
            className='h-full w-full object-cover'
          />
        ) : person ? (
          fallback
        ) : null}
      </div>
      <div
        className={`absolute -right-0.5 -bottom-0.5 flex size-3.5 items-center justify-center rounded-full ring-1 ring-raised ${getGenderStyle(person.gender)}`}>
        {person.gender === 'male' ? (
          <MaleIcon className='size-2.5' label={t('male')} />
        ) : person.gender === 'female' ? (
          <FemaleIcon className='size-2.5' label={t('female')} />
        ) : null}
      </div>
    </div>
  )
}

export function PersonOptionRow({
  person,
  isSelected,
  isActive = false,
  optionId,
  onHover,
  onSelect
}: {
  person: Person
  isSelected: boolean
  isActive?: boolean
  optionId?: string
  onHover?: () => void
  onSelect: (id: string) => void
}) {
  const { t } = useI18n()
  return (
    <button
      type='button'
      id={optionId}
      role='option'
      aria-selected={isSelected}
      tabIndex={-1}
      onMouseEnter={onHover}
      onMouseDown={(e) => e.preventDefault()}
      onClick={() => onSelect(person.id)}
      data-highlighted={isActive || undefined}
      className='vui-menu-item py-1.5 text-sm'>
      <PersonAvatarBadge
        person={person}
        bgClassName={getAvatarBg(person.gender)}
        fallback={<DefaultAvatar gender={person.gender} size={32} />}
      />

      <div className='min-w-0 flex-1 text-left'>
        <p className='truncate font-medium'>
          {person.full_name}{' '}
          {person.birth_year ? (
            <span className='font-normal text-ink-muted'>
              ({person.birth_year})
            </span>
          ) : null}
        </p>
        {person.generation != null && (
          <p className='text-sm font-medium text-ink-muted'>
            {t('generationLabel', { generation: person.generation })}
          </p>
        )}
      </div>

      {isSelected && (
        <CheckIcon
          className='size-4 shrink-0 text-primary'
          aria-hidden='true'
        />
      )}
    </button>
  )
}

export function SelectorTrigger({
  currentPerson,
  selectedId,
  showAllOption,
  resolvedLabel,
  resolvedAllOptionLabel,
  allOptionIcon: AllIcon = DatabaseIcon,
  resolvedPlaceholder,
  label,
  isOpen,
  listId,
  buttonRef,
  onToggle
}: {
  currentPerson: Person | undefined
  selectedId?: string | null
  showAllOption: boolean
  resolvedLabel: string
  resolvedAllOptionLabel: string
  allOptionIcon?: ComponentType<IconProps>
  resolvedPlaceholder: string
  label?: string
  isOpen: boolean
  listId: string
  buttonRef?: React.Ref<HTMLButtonElement>
  onToggle: () => void
}) {
  const isAllSelected = Boolean(showAllOption) && selectedId === null
  return (
    <button
      ref={buttonRef}
      type='button'
      aria-haspopup='listbox'
      aria-expanded={isOpen}
      aria-controls={isOpen ? listId : undefined}
      onClick={onToggle}
      className='vui-input flex w-full items-center gap-3 py-1.5 text-left text-sm'>
      {currentPerson ? (
        <PersonAvatarBadge
          person={currentPerson}
          bgClassName={`${getAvatarBg(currentPerson.gender)} text-canvas`}
          fallback={<DefaultAvatar gender={currentPerson.gender} size={32} />}
        />
      ) : (
        <div className='relative shrink-0'>
          <div
            className={`flex size-8 items-center justify-center overflow-hidden rounded-full text-sm font-medium ring-1 ring-line ${
              isAllSelected ? 'bg-fill text-ink' : 'bg-fill text-ink-muted'
            }`}>
            {isAllSelected ? (
              <AllIcon className='size-4' aria-hidden='true' />
            ) : (
              '?'
            )}
          </div>
        </div>
      )}

      <div className='min-w-0 flex-1 text-left'>
        {label && (
          <p className='mb-0.5 text-sm leading-tight text-ink-muted'>
            {resolvedLabel}
          </p>
        )}
        <p className='truncate leading-tight font-medium text-ink select-none'>
          {currentPerson
            ? `${currentPerson.full_name} ${currentPerson.birth_year ? `(${currentPerson.birth_year})` : ''}`
            : isAllSelected
              ? resolvedAllOptionLabel
              : resolvedPlaceholder}
        </p>
      </div>

      <m.div
        animate={{ rotate: isOpen ? 180 : 0 }}
        transition={{ duration: 0.3, ease: 'easeInOut' }}>
        <ChevronDownIcon
          aria-hidden='true'
          className={`block size-4 shrink-0 transition-colors ${isOpen ? 'text-primary' : 'text-ink-muted'}`}
        />
      </m.div>
    </button>
  )
}

export function SelectorDropdown({
  showAllOption,
  searchTerm,
  onSearchTermChange,
  resolvedAllOptionLabel,
  allOptionIcon: AllIcon = DatabaseIcon,
  selectedId,
  onSelect,
  onClose,
  listId,
  filteredPersons
}: {
  showAllOption: boolean
  searchTerm: string
  onSearchTermChange: (value: string) => void
  resolvedAllOptionLabel: string
  allOptionIcon?: ComponentType<IconProps>
  selectedId?: string | null
  onSelect: (personId: string | null) => void
  onClose: () => void
  listId: string
  filteredPersons: Person[]
}) {
  const { t } = useI18n()
  const baseId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const [active, setActive] = useState(0)
  const showAll = showAllOption && searchTerm.trim() === ''
  const optionIds: (string | null)[] = [
    ...(showAll ? [null] : []),
    ...filteredPersons.map((p) => p.id)
  ]
  const optionDomId = (i: number) => `${baseId}-opt-${i}`
  const offset = showAll ? 1 : 0

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  const onInputKeyDown = (e: React.KeyboardEvent) => {
    if (isImeComposing(e)) return
    const result = pickerKeyNavigation(e.key, active, optionIds.length)
    if (!result.handled) return
    e.preventDefault()
    setActive(Math.max(result.active, 0))
    if (result.action === 'close') onClose()
    else if (result.action === 'select') onSelect(optionIds[result.active])
  }
  return (
    <m.div
      initial={{ opacity: 0, y: 8, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 8, scale: 0.98 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      className='vui-menu absolute z-50 mt-2 flex max-h-80 w-full flex-col overflow-hidden p-0'>
      <div className='sticky top-0 z-10 border-b border-line bg-raised p-2'>
        <div className='relative'>
          <SearchIcon
            className='pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-muted'
            aria-hidden='true'
          />
          <input
            ref={inputRef}
            type='text'
            role='combobox'
            aria-expanded='true'
            aria-controls={listId}
            aria-autocomplete='list'
            aria-activedescendant={
              optionIds.length > 0
                ? optionDomId(Math.min(active, optionIds.length - 1))
                : undefined
            }
            aria-label={t('searchMembers')}
            onKeyDown={onInputKeyDown}
            className='vui-input w-full pl-9'
            placeholder={t('searchMembers')}
            value={searchTerm}
            onChange={(e) => {
              onSearchTermChange(e.target.value)
              setActive(0)
            }}
          />
        </div>
      </div>
      <div
        id={listId}
        role='listbox'
        aria-label={t('searchMembers')}
        className='custom-scrollbar flex-1 overflow-y-auto p-1'>
        {showAll && (
          <button
            type='button'
            id={optionDomId(0)}
            role='option'
            aria-selected={selectedId === null}
            tabIndex={-1}
            onMouseEnter={() => setActive(0)}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => onSelect(null)}
            data-highlighted={active === 0 || undefined}
            className='vui-menu-item py-1.5 text-sm'>
            <div className='relative shrink-0'>
              <div className='flex size-8 items-center justify-center rounded-full bg-fill text-ink ring-1 ring-line'>
                <AllIcon className='size-4' aria-hidden='true' />
              </div>
            </div>
            <div className='min-w-0 flex-1 text-left'>
              <p className='truncate font-medium'>{resolvedAllOptionLabel}</p>
            </div>
            {selectedId === null && (
              <CheckIcon
                className='size-4 shrink-0 text-primary'
                aria-hidden='true'
              />
            )}
          </button>
        )}

        {filteredPersons.length > 0 ? (
          <div className='space-y-0.5'>
            {filteredPersons.map((person, i) => (
              <PersonOptionRow
                key={person.id}
                optionId={optionDomId(i + offset)}
                isActive={i + offset === active}
                onHover={() => setActive(i + offset)}
                person={person}
                isSelected={person.id === selectedId}
                onSelect={onSelect}
              />
            ))}
          </div>
        ) : (
          <div className='flex flex-col items-center justify-center gap-2 px-4 py-8 text-center'>
            <div className='mb-1 flex size-10 items-center justify-center rounded-full bg-fill'>
              <SearchIcon
                className='size-5 text-line-strong'
                aria-hidden='true'
              />
            </div>
            <div className='text-sm font-medium text-ink-muted'>
              {t('noSearchResults')}
            </div>
            <div className='text-sm text-ink-muted'>{t('tryOtherName')}</div>
          </div>
        )}
      </div>
    </m.div>
  )
}
