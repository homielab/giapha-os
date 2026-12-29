'use client'

import type { IconProps } from '@homielab/vui-react/icon'
import { AnimatePresence } from 'framer-motion'
import { useEffect, useId, useRef, useState, type ComponentType } from 'react'

import { MemberAvatarUrls } from '@/components/member/MemberAvatarUrl'
import {
  SelectorDropdown,
  SelectorTrigger
} from '@/components/member/PersonSelectorParts'
import { Person } from '@/core/types'
import { useI18n } from '@/lib/i18n/useI18n'
import { filterRootPersons } from '@/utils/pickerNavigation'

export default function PersonSelector({
  persons,
  selectedId,
  onSelect,
  placeholder,
  label,
  className = 'w-full sm:w-72',
  showAllOption = false,
  allOptionLabel,
  allOptionIcon
}: {
  persons: Person[]
  selectedId?: string | null
  onSelect: (id: string | null) => void
  placeholder?: string
  label?: string
  className?: string
  showAllOption?: boolean
  allOptionLabel?: string
  /** Icon of the "all" option (default: a database, for all data). */
  allOptionIcon?: ComponentType<IconProps>
}) {
  const { t } = useI18n()
  const resolvedPlaceholder = placeholder ?? t('choosePerson')
  const resolvedLabel = label ?? t('displayRoot')
  const resolvedAllOptionLabel = allOptionLabel ?? t('allData')
  const [isOpen, setIsOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const dropdownRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const listId = useId()

  const currentPerson = persons.find((p) => p.id === selectedId)

  const filteredPersons = filterRootPersons(persons, searchTerm)

  const handleSelect = (personId: string | null) => {
    onSelect(personId)
    setIsOpen(false)
    setSearchTerm('')
    buttonRef.current?.focus()
  }

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  return (
    <div className={`relative ${className}`} ref={dropdownRef}>
      {/* Its own photo addresses where the screen around it has none (the app) */}
      <MemberAvatarUrls members={persons}>
        <SelectorTrigger
          currentPerson={currentPerson}
          selectedId={selectedId}
          showAllOption={showAllOption}
          resolvedLabel={resolvedLabel}
          resolvedAllOptionLabel={resolvedAllOptionLabel}
          allOptionIcon={allOptionIcon}
          resolvedPlaceholder={resolvedPlaceholder}
          label={label}
          isOpen={isOpen}
          listId={listId}
          buttonRef={buttonRef}
          onToggle={() => setIsOpen(!isOpen)}
        />

        <AnimatePresence>
          {isOpen && (
            <SelectorDropdown
              showAllOption={showAllOption}
              searchTerm={searchTerm}
              onSearchTermChange={setSearchTerm}
              resolvedAllOptionLabel={resolvedAllOptionLabel}
              allOptionIcon={allOptionIcon}
              selectedId={selectedId}
              onSelect={handleSelect}
              onClose={() => {
                setIsOpen(false)
                setSearchTerm('')
                buttonRef.current?.focus()
              }}
              listId={listId}
              filteredPersons={filteredPersons}
            />
          )}
        </AnimatePresence>
      </MemberAvatarUrls>
    </div>
  )
}
