'use client'

import { Input } from '@homielab/vui-react/input'
import { Textarea } from '@homielab/vui-react/textarea'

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
      <Input
        id='member-other-names'
        label={t('otherNames')}
        type='text'
        maxLength={MAX_NOTE}
        value={otherNames}
        onChange={(e) => onOtherNamesChange(e.target.value)}
        placeholder={t('otherNamesPlaceholder')}
      />

      <Textarea
        id='member-note'
        label={t('note')}
        rows={3}
        maxLength={MAX_NOTE}
        showCount
        value={note}
        onChange={(e) => onNoteChange(e.target.value)}
        placeholder={t('notePlaceholder')}
        className='resize-none'
      />
    </div>
  )
}
