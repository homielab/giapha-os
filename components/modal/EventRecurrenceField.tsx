'use client'

import { RepeatIcon } from '@homielab/vui-react/icons'
import { Select } from '@homielab/vui-react/select'

import type { TranslationKey } from '@/lib/i18n/messages'
import { useI18n } from '@/lib/i18n/useI18n'
import {
  CUSTOM_EVENT_RECURRENCES,
  toRecurrence,
  type CustomEventRecurrence
} from '@/utils/eventHelpers'

const LABELS: Record<CustomEventRecurrence, TranslationKey> = {
  none: 'recurrenceNone',
  yearly_solar: 'recurrenceYearlySolar',
  yearly_lunar: 'recurrenceYearlyLunar'
}

interface EventRecurrenceFieldProps {
  recurrence: CustomEventRecurrence
  onRecurrenceChange: (value: CustomEventRecurrence) => void
}

export default function EventRecurrenceField({
  recurrence,
  onRecurrenceChange
}: EventRecurrenceFieldProps) {
  const { t } = useI18n()
  return (
    <div className='grid grid-cols-1 gap-y-1'>
      <RepeatIcon
        className='pointer-events-none z-10 col-start-1 row-start-2 ml-3 size-4 self-center text-ink-muted'
        aria-hidden='true'
      />
      <Select
        id='custom-event-recurrence'
        label={t('eventRecurrence')}
        hint={
          recurrence === 'yearly_lunar' ? t('recurrenceLunarHint') : undefined
        }
        value={recurrence}
        onChange={(e) => onRecurrenceChange(toRecurrence(e.target.value))}
        className='pl-9'
        fieldClassName='contents *:col-start-1 [&>:nth-child(2)]:row-start-2'>
        {CUSTOM_EVENT_RECURRENCES.map((value) => (
          <option key={value} value={value}>
            {t(LABELS[value])}
          </option>
        ))}
      </Select>
    </div>
  )
}
