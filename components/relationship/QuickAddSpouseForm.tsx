'use client'

import { Alert } from '@homielab/vui-react/alert'
import { Button } from '@homielab/vui-react/button'
import { Input } from '@homielab/vui-react/input'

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
        <Input
          id='spouse-name'
          label={t('fullName')}
          required
          name='spouse-name'
          type='text'
          placeholder={t('fullNamePlaceholder')}
          maxLength={MAX_NAME}
          value={newSpouseName}
          onChange={(e) => onNameChange(e.target.value)}
        />

        <Input
          id='spouse-birth-year'
          label={t('optionalBirthYear')}
          name='spouse-birth-year'
          type='number'
          placeholder={t('birthYearExample')}
          value={newSpouseBirthYear}
          onChange={(e) => onBirthYearChange(e.target.value)}
        />

        <Input
          id='spouse-note'
          label={t('relationshipNoteExample')}
          name='spouse-note'
          type='text'
          placeholder={t('optional')}
          maxLength={MAX_NOTE}
          value={newSpouseNote}
          onChange={(e) => onNoteChange(e.target.value)}
        />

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
          <Button
            onClick={onSave}
            loading={processing}
            disabled={!newSpouseName.trim()}
            className='flex-1'>
            {processing ? t('saving') : t('save')}
          </Button>
          <Button variant='secondary' onClick={onCancel}>
            {t('cancel')}
          </Button>
        </div>
        {error && (
          <Alert
            tone='danger'
            live
            className='animate-in fade-in slide-in-from-top-1 mt-2'>
            {error}
          </Alert>
        )}
      </div>
    </div>
  )
}
