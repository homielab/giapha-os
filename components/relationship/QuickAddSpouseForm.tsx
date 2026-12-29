'use client'

import { MAX_NAME, MAX_NOTE } from '@/core/members/limits'
import { useI18n } from '@/lib/i18n/useI18n'

interface QuickAddSpouseFormProps {
  personGender: 'male' | 'female' | 'other'
  newSpouseName: string
  onNameChange: (value: string) => void
  newSpouseBirthYear: string
  onBirthYearChange: (value: string) => void
  newSpouseNote: string
  onNoteChange: (value: string) => void
  processing: boolean
  error: string | null
  onSave: () => void
  onCancel: () => void
}

export default function QuickAddSpouseForm({
  personGender,
  newSpouseName,
  onNameChange,
  newSpouseBirthYear,
  onBirthYearChange,
  newSpouseNote,
  onNoteChange,
  processing,
  error,
  onSave,
  onCancel
}: QuickAddSpouseFormProps) {
  const { t } = useI18n()
  return (
    <div className='mt-4 rounded-lg border border-line bg-fill p-4 [--vui-focus-gap:var(--vui-color-bg-raised)] sm:p-5'>
      <h3 className='mb-3 text-base font-semibold text-ink'>
        {t('addQuickSpouse')}
      </h3>

      <div className='space-y-3'>
        <div className='vui-field'>
          <label htmlFor='spouse-name' className='vui-label'>
            {t('fullName')} <span className='vui-required'>*</span>
          </label>
          <input
            id='spouse-name'
            name='spouse-name'
            type='text'
            placeholder={t('fullNamePlaceholder')}
            maxLength={MAX_NAME}
            value={newSpouseName}
            onChange={(e) => onNameChange(e.target.value)}
            className='vui-input w-full'
          />
        </div>

        <div className='vui-field'>
          <label htmlFor='spouse-birth-year' className='vui-label'>
            {t('optionalBirthYear')}
          </label>
          <input
            id='spouse-birth-year'
            name='spouse-birth-year'
            type='number'
            placeholder={t('birthYearExample')}
            value={newSpouseBirthYear}
            onChange={(e) => onBirthYearChange(e.target.value)}
            className='vui-input w-full'
          />
        </div>

        <div className='vui-field'>
          <label htmlFor='spouse-note' className='vui-label'>
            {t('relationshipNoteExample')}
          </label>
          <input
            id='spouse-note'
            name='spouse-note'
            type='text'
            placeholder={t('optional')}
            maxLength={MAX_NOTE}
            value={newSpouseNote}
            onChange={(e) => onNoteChange(e.target.value)}
            className='vui-input w-full'
          />
        </div>

        <p className='mt-1 text-sm text-ink-muted italic'>
          {t('autoGenderNote', {
            gender:
              personGender === 'male'
                ? t('female')
                : personGender === 'female'
                  ? t('male')
                  : t('female')
          })}
        </p>

        <div className='flex gap-2 pt-2'>
          <button
            type='button'
            onClick={onSave}
            disabled={!newSpouseName.trim() || processing}
            className='vui-btn flex-1'
            data-variant='primary'>
            {processing ? t('saving') : t('save')}
          </button>
          <button
            type='button'
            onClick={onCancel}
            className='vui-btn'
            data-variant='secondary'>
            {t('cancel')}
          </button>
        </div>
        {error && (
          <div
            role='alert'
            className='vui-alert animate-in fade-in slide-in-from-top-1 mt-2'
            data-tone='danger'>
            <p className='vui-alert-text'>{error}</p>
          </div>
        )}
      </div>
    </div>
  )
}
