'use client'

import { MAX_NAME } from '@/core/members/limits'
import { useI18n } from '@/lib/i18n/useI18n'

interface EventNameFieldProps {
  name: string
  onNameChange: (value: string) => void
}

export default function EventNameField({
  name,
  onNameChange
}: EventNameFieldProps) {
  const { t } = useI18n()
  return (
    <div className='vui-field'>
      <label htmlFor='custom-event-name' className='vui-label'>
        {t('eventName')} <span className='vui-required'>*</span>
      </label>
      <input
        id='custom-event-name'
        required
        type='text'
        className='vui-input w-full'
        placeholder={t('eventNamePlaceholder')}
        maxLength={MAX_NAME}
        value={name}
        onChange={(e) => onNameChange(e.target.value)}
      />
    </div>
  )
}
