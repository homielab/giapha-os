'use client'

import { useI18n } from '@/lib/i18n/useI18n'
import { MAX_NAME } from '@/utils/limits'

const inputClasses =
  'bg-raised text-ink placeholder-ink-muted block w-full rounded-lg border border-line-strong  focus:border-primary focus:ring-2 focus:ring-focus focus:bg-raised text-sm px-4 py-3 transition outline-none!'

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
    <div>
      <label
        htmlFor='custom-event-name'
        className='mb-1.5 block text-sm font-medium text-ink'>
        {t('eventName')} <span className='text-danger'>*</span>
      </label>
      <input
        id='custom-event-name'
        required
        type='text'
        className={inputClasses}
        placeholder={t('eventNamePlaceholder')}
        maxLength={MAX_NAME}
        value={name}
        onChange={(e) => onNameChange(e.target.value)}
      />
    </div>
  )
}
