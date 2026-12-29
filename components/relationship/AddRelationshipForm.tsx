'use client'

import { Button } from '@homielab/vui-react/button'
import { Input } from '@homielab/vui-react/input'
import { Select } from '@homielab/vui-react/select'
import { useId, useState } from 'react'

import { MAX_NOTE } from '@/core/members/limits'
import { Person, RelationshipType } from '@/core/types'
import { useI18n } from '@/lib/i18n/useI18n'
import { formatDisplayDate } from '@/utils/dateHelpers'
import { isImeComposing, pickerKeyNavigation } from '@/utils/pickerNavigation'

interface AddRelationshipFormProps {
  newRelNote: string
  onNoteChange: (value: string) => void
  newRelDirection: 'parent' | 'child' | 'spouse'
  onDirectionChange: (value: 'parent' | 'child' | 'spouse') => void
  newRelType: RelationshipType
  onTypeChange: (value: RelationshipType) => void
  searchTerm: string
  onSearchTermChange: (value: string) => void
  searchResults: PickerPerson[]
  recentMembers: PickerPerson[]
  selectedTargetId: string | null
  onTargetSelect: (person: PickerPerson) => void
  processing: boolean
  onSave: () => void
  onCancel: () => void
}

/** The few person fields the relationship picker lists and needs to choose one. */
export type PickerPerson = Pick<
  Person,
  | 'id'
  | 'full_name'
  | 'gender'
  | 'birth_year'
  | 'birth_month'
  | 'birth_day'
  | 'other_names'
>

export default function AddRelationshipForm({
  newRelNote,
  onNoteChange,
  newRelDirection,
  onDirectionChange,
  newRelType,
  onTypeChange,
  searchTerm,
  onSearchTermChange,
  searchResults,
  recentMembers,
  selectedTargetId,
  onTargetSelect,
  processing,
  onSave,
  onCancel
}: AddRelationshipFormProps) {
  const { t } = useI18n()
  const listId = useId()
  const [active, setActive] = useState(0)
  // Escape or a choice hides the list until the text changes again.
  const [dismissed, setDismissed] = useState(false)

  const showingRecent =
    searchResults.length === 0 &&
    searchTerm.length === 0 &&
    !selectedTargetId &&
    recentMembers.length > 0
  const options = searchResults.length > 0 ? searchResults : recentMembers
  const listOpen = !dismissed && (searchResults.length > 0 || showingRecent)
  const optionId = (i: number) => `${listId}-opt-${i}`

  const choose = (p: PickerPerson) => {
    onTargetSelect(p)
    setDismissed(true)
  }

  const onSearchKeyDown = (e: React.KeyboardEvent) => {
    if (!listOpen || isImeComposing(e)) return
    const result = pickerKeyNavigation(e.key, active, options.length)
    if (!result.handled) return
    e.preventDefault()
    setActive(Math.max(result.active, 0))
    if (result.action === 'close') setDismissed(true)
    else if (result.action === 'select') choose(options[result.active])
  }

  return (
    <div className='mt-4 rounded-lg border border-line bg-fill p-4 [--vui-focus-gap:var(--vui-color-bg-raised)] sm:p-5'>
      <h3 className='mb-3 text-base font-semibold text-ink'>
        {t('relationshipAddTitle')}
      </h3>

      <div className='space-y-3'>
        <Input
          id='rel-note'
          label={t('relationshipNote')}
          name='rel-note'
          type='text'
          placeholder={t('relationshipNotePlaceholder')}
          maxLength={MAX_NOTE}
          value={newRelNote}
          onChange={(e) => onNoteChange(e.target.value)}
        />

        <Select
          id='rel-direction'
          label={t('relationshipType')}
          name='rel-direction'
          value={newRelDirection}
          onChange={(e) =>
            onDirectionChange(e.target.value as 'parent' | 'child' | 'spouse')
          }>
          <option value='parent'>{t('relationParentOption')}</option>
          <option value='spouse'>{t('relationSpouseOption')}</option>
          <option value='child'>{t('relationChildOption')}</option>
        </Select>

        {/* Child Type Sub-selection */}
        {(newRelDirection === 'child' || newRelDirection === 'parent') && (
          <Select
            id='rel-type'
            label={t('relationshipDetails')}
            name='rel-type'
            value={newRelType}
            onChange={(e) => onTypeChange(e.target.value as RelationshipType)}>
            <option value='biological_child'>{t('biologicalChild')}</option>
            <option value='adopted_child'>{t('adoptedChild')}</option>
          </Select>
        )}

        <div className='flex flex-col gap-1'>
          <Input
            id='rel-search'
            label={t('searchRelative')}
            name='rel-search'
            type='text'
            placeholder={t('searchRelativePlaceholder')}
            value={searchTerm}
            role='combobox'
            aria-expanded={listOpen}
            aria-controls={listId}
            aria-autocomplete='list'
            aria-activedescendant={listOpen ? optionId(active) : undefined}
            autoComplete='off'
            onKeyDown={onSearchKeyDown}
            onChange={(e) => {
              onSearchTermChange(e.target.value)
              setActive(0)
              setDismissed(false)
            }}
          />
          {/* Search Results Dropdown */}
          {listOpen && (
            <div className='mt-2 max-h-62.5 overflow-y-auto rounded-md border border-line bg-raised'>
              <div
                id={`${listId}-label`}
                className='sticky top-0 z-10 border-b border-line bg-raised px-3 py-1.5 text-sm font-medium text-ink-muted'>
                {searchResults.length > 0
                  ? t('searchResults')
                  : t('recentMembers')}
              </div>
              <ul
                id={listId}
                role='listbox'
                aria-labelledby={`${listId}-label`}>
                {options.map((p, i) => (
                  <li
                    key={p.id}
                    id={optionId(i)}
                    role='option'
                    aria-selected={i === active}
                    onMouseEnter={() => setActive(i)}
                    onClick={() => choose(p)}
                    className={`flex cursor-pointer items-center justify-between border-b border-line px-3 py-2 text-sm last:border-0 hover:bg-primary-soft ${
                      i === active ? 'bg-primary-soft' : ''
                    }`}>
                    <div className='flex items-center gap-2'>
                      <span
                        aria-hidden='true'
                        className={`flex size-3 shrink-0 items-center justify-center rounded-full text-sm font-medium text-canvas ${
                          p.gender === 'male'
                            ? 'bg-info'
                            : p.gender === 'female'
                              ? 'bg-highlight'
                              : 'bg-ink-muted'
                        }`}>
                        {p.gender === 'male'
                          ? '♂'
                          : p.gender === 'female'
                            ? '♀'
                            : '?'}
                      </span>
                      <span className='font-medium text-ink'>
                        {p.full_name}
                      </span>
                    </div>
                    <span className='text-sm text-ink-muted'>
                      {formatDisplayDate(
                        p.birth_year,
                        p.birth_month,
                        p.birth_day,
                        t
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <p role='status' aria-live='polite' className='sr-only'>
            {listOpen ? t('pickerResultsCount', { count: options.length }) : ''}
          </p>
          {selectedTargetId && (
            <p className='mt-1 text-sm text-success'>
              {t('selectedPerson', { name: searchTerm })}
            </p>
          )}
        </div>

        <div className='flex gap-2 pt-2'>
          <Button
            onClick={onSave}
            loading={processing}
            disabled={!selectedTargetId}
            className='flex-1'>
            {processing ? t('saving') : t('save')}
          </Button>
          <Button variant='secondary' onClick={onCancel}>
            {t('cancel')}
          </Button>
        </div>
      </div>
    </div>
  )
}
