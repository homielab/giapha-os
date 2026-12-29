'use client'

import { RepeatIcon } from '@homielab/vui-react/icons'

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
    <div className='vui-field'>
      <label htmlFor='custom-event-recurrence' className='vui-label'>
        {t('eventRecurrence')}
      </label>
      <div className='vui-select-wrap'>
        <RepeatIcon
          className='pointer-events-none absolute top-1/2 left-3 z-10 size-4 -translate-y-1/2 text-ink-muted'
          aria-hidden='true'
        />
        <select
          id='custom-event-recurrence'
          value={recurrence}
          aria-describedby={
            recurrence === 'yearly_lunar'
              ? 'custom-event-recurrence-hint'
              : undefined
          }
          onChange={(e) => onRecurrenceChange(toRecurrence(e.target.value))}
          className='vui-select w-full pl-9'>
          {CUSTOM_EVENT_RECURRENCES.map((value) => (
            <option key={value} value={value}>
              {t(LABELS[value])}
            </option>
          ))}
        </select>
      </div>
      {recurrence === 'yearly_lunar' && (
        <p id='custom-event-recurrence-hint' className='vui-hint'>
          {t('recurrenceLunarHint')}
        </p>
      )}
    </div>
  )
}
