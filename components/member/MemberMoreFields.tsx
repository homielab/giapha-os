'use client'

import { MAX_NOTE } from '@/core/members/limits'
import { useI18n } from '@/lib/i18n/useI18n'

interface MemberMoreFieldsProps {
  otherNames: string
  onOtherNamesChange: (value: string) => void
  note: string
  onNoteChange: (value: string) => void
}

/** Other names and the free note. */
export default function MemberMoreFields({
  otherNames,
  onOtherNamesChange,
  note,
  onNoteChange
}: MemberMoreFieldsProps) {
  const { t } = useI18n()
  return (
    <div className='flex flex-col gap-6'>
      <div className='vui-field'>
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
    </div>
  )
}
