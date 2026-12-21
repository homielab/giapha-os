'use client'

import { Repeat } from 'lucide-react'

import type { TranslationKey } from '@/lib/i18n/messages'
import { useI18n } from '@/lib/i18n/useI18n'
import {
  CUSTOM_EVENT_RECURRENCES,
  toRecurrence,
  type CustomEventRecurrence
} from '@/utils/eventHelpers'

const inputClasses =
  'bg-raised text-ink block w-full rounded-lg border border-line-strong  focus:border-primary focus:ring-2 focus:ring-focus focus:bg-raised text-sm px-4 py-3 transition-colors outline-none!'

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
    <div>
      <label
        htmlFor='custom-event-recurrence'
        className='mb-1.5 block text-sm font-medium text-ink'>
        {t('eventRecurrence')}
      </label>
      <div className='relative'>
        <Repeat className='pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-ink-muted' />
        <select
          id='custom-event-recurrence'
          value={recurrence}
          aria-describedby={
            recurrence === 'yearly_lunar'
              ? 'custom-event-recurrence-hint'
              : undefined
          }
          onChange={(e) => onRecurrenceChange(toRecurrence(e.target.value))}
          className={`${inputClasses} appearance-none pl-11`}>
          {CUSTOM_EVENT_RECURRENCES.map((value) => (
            <option key={value} value={value}>
              {t(LABELS[value])}
            </option>
          ))}
        </select>
      </div>
      {recurrence === 'yearly_lunar' && (
        <p
          id='custom-event-recurrence-hint'
          className='mt-1.5 text-sm text-ink-muted'>
          {t('recurrenceLunarHint')}
        </p>
      )}
    </div>
  )
}
