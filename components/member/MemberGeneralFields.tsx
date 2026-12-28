'use client'

import { AnimatePresence, m } from 'framer-motion'

import { MAX_NAME, MAX_NOTE } from '@/core/members/limits'
import { Gender } from '@/core/types'
import { useI18n } from '@/lib/i18n/useI18n'

interface MemberGeneralFieldsProps {
  fullName: string
  onFullNameChange: (value: string) => void
  otherNames: string
  onOtherNamesChange: (value: string) => void
  gender: Gender
  onGenderChange: (value: Gender) => void
  isInLaw: boolean
  onIsInLawChange: (value: boolean) => void
  birthOrder: number | ''
  onBirthOrderChange: (value: number | '') => void
  generation: number | ''
  onGenerationChange: (value: number | '') => void
  hasGenerationChanged: boolean
  updateDescendantGenerations: boolean
  onUpdateDescendantGenerationsChange: (value: boolean) => void
  birthDay: number | ''
  onBirthDayChange: (value: number | '') => void
  birthMonth: number | ''
  onBirthMonthChange: (value: number | '') => void
  birthYear: number | ''
  onBirthYearChange: (value: number | '') => void
  note: string
  onNoteChange: (value: string) => void
}

export default function MemberGeneralFields({
  fullName,
  onFullNameChange,
  otherNames,
  onOtherNamesChange,
  gender,
  onGenderChange,
  isInLaw,
  onIsInLawChange,
  birthOrder,
  onBirthOrderChange,
  generation,
  onGenerationChange,
  hasGenerationChanged,
  updateDescendantGenerations,
  onUpdateDescendantGenerationsChange,
  birthDay,
  onBirthDayChange,
  birthMonth,
  onBirthMonthChange,
  birthYear,
  onBirthYearChange,
  note,
  onNoteChange
}: MemberGeneralFieldsProps) {
  const { t } = useI18n()
  return (
    <>
      <div className='vui-field md:col-span-1'>
        <label htmlFor='member-full-name' className='vui-label'>
          {t('fullName')} <span className='vui-required'>*</span>
        </label>
        <input
          id='member-full-name'
          type='text'
          required
          maxLength={MAX_NAME}
          value={fullName}
          onChange={(e) => onFullNameChange(e.target.value)}
          className='vui-input w-full'
          placeholder={t('fullNamePlaceholder')}
        />
      </div>

      <div className='vui-field md:col-span-1'>
        <label htmlFor='member-other-names' className='vui-label'>
          {t('otherNames')}
        </label>
        <input
          id='member-other-names'
          type='text'
          maxLength={MAX_NOTE}
          value={otherNames}
          onChange={(e) => onOtherNamesChange(e.target.value)}
          className='vui-input w-full'
          placeholder={t('otherNamesPlaceholder')}
        />
      </div>

      <div className='vui-field'>
        <label htmlFor='member-gender' className='vui-label'>
          {t('gender')} <span className='vui-required'>*</span>
        </label>
        <div className='vui-select-wrap'>
          <select
            id='member-gender'
            value={gender}
            onChange={(e) => onGenderChange(e.target.value as Gender)}
            className='vui-select w-full'>
            <option value='male'>{t('male')}</option>
            <option value='female'>{t('female')}</option>
            <option value='other'>{t('otherGender')}</option>
          </select>
        </div>
      </div>

      <div className='mt-2 flex items-center sm:mt-7'>
        <label className='vui-check text-sm'>
          <input
            type='checkbox'
            checked={isInLaw}
            onChange={(e) => onIsInLawChange(e.target.checked)}
            className='vui-checkbox'
          />
          {t('inLaw')}
        </label>
      </div>

      <div className='vui-field'>
        <label htmlFor='member-birth-order' className='vui-label'>
          {t('birthOrder')}
        </label>
        <input
          id='member-birth-order'
          type='number'
          step='1'
          min='1'
          placeholder={t('birthOrderPlaceholder')}
          value={birthOrder}
          onChange={(e) =>
            onBirthOrderChange(e.target.value ? Number(e.target.value) : '')
          }
          aria-describedby='member-birth-order-hint'
          className='vui-input w-full'
        />
        <p id='member-birth-order-hint' className='vui-hint'>
          {t('leaveBlank')}
        </p>
      </div>

      <div className='vui-field'>
        <label htmlFor='member-generation' className='vui-label'>
          {t('generation')}
        </label>
        <input
          id='member-generation'
          type='number'
          step='1'
          min='1'
          placeholder={t('generationPlaceholder')}
          value={generation}
          onChange={(e) =>
            onGenerationChange(e.target.value ? Number(e.target.value) : '')
          }
          aria-describedby='member-generation-hint'
          className='vui-input w-full'
        />
        <p id='member-generation-hint' className='vui-hint'>
          {t('leaveBlank')}
        </p>

        <AnimatePresence>
          {hasGenerationChanged && (
            <m.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className='mt-3 overflow-hidden'>
              <div className='vui-check-item rounded-md bg-accent-soft p-3'>
                <label className='vui-check text-sm font-medium'>
                  <input
                    type='checkbox'
                    checked={updateDescendantGenerations}
                    onChange={(e) =>
                      onUpdateDescendantGenerationsChange(e.target.checked)
                    }
                    aria-describedby='member-update-descendants-hint'
                    className='vui-checkbox'
                  />
                  {t('updateDescendant')}
                </label>
                <p
                  id='member-update-descendants-hint'
                  className='vui-check-hint mt-1'>
                  {t('updateDescendantDescription')}
                </p>
              </div>
            </m.div>
          )}
        </AnimatePresence>
      </div>

      <div className='vui-field md:col-span-2'>
        <label
          id='member-birth-date-label'
          htmlFor='member-birth-day'
          className='vui-label'>
          {t('solarBirthDate')}
        </label>
        <div
          role='group'
          aria-labelledby='member-birth-date-label'
          className='grid grid-cols-3 gap-3'>
          <input
            id='member-birth-day'
            type='number'
            step='1'
            aria-label={t('day')}
            placeholder={t('day')}
            min='1'
            max='31'
            value={birthDay}
            onChange={(e) =>
              onBirthDayChange(e.target.value ? Number(e.target.value) : '')
            }
            className='vui-input w-full'
          />
          <input
            type='number'
            step='1'
            aria-label={t('month')}
            placeholder={t('month')}
            min='1'
            max='12'
            value={birthMonth}
            onChange={(e) =>
              onBirthMonthChange(e.target.value ? Number(e.target.value) : '')
            }
            className='vui-input w-full'
          />
          <input
            type='number'
            step='1'
            aria-label={t('year')}
            min='1000'
            max='9999'
            placeholder={t('year')}
            value={birthYear}
            onChange={(e) =>
              onBirthYearChange(e.target.value ? Number(e.target.value) : '')
            }
            className='vui-input w-full'
          />
        </div>
      </div>

      <div className='vui-field md:col-span-2'>
        <label htmlFor='member-note' className='vui-label'>
          {t('note')}
        </label>
        <textarea
          id='member-note'
          rows={3}
          maxLength={MAX_NOTE}
          value={note}
          onChange={(e) => onNoteChange(e.target.value)}
          placeholder={t('notePlaceholder')}
          className='vui-input w-full resize-none'
        />
        <div className='vui-field-foot justify-end'>
          <p className='vui-field-count' aria-live='off'>
            {note.length}/{MAX_NOTE}
          </p>
        </div>
      </div>
    </>
  )
}
