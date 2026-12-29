'use client'

import { Fieldset } from '@homielab/vui-react/fieldset'
import { Input } from '@homielab/vui-react/input'
import type { ReactNode } from 'react'

import { useI18n } from '@/lib/i18n/useI18n'

type DatePart = 'day' | 'month' | 'year'

interface MemberDateFieldProps {
  legend: string
  /** The `id` of the day: a failed save marks a date there. */
  dayId: string
  /** 31, or 30 for a lunar date. */
  maxDay: 30 | 31
  day: number | ''
  month: number | ''
  year: number | ''
  onChange: (part: DatePart, value: string) => void
  /** Shown under the three boxes. */
  children?: ReactNode
}

/** A date in three boxes, any of which may stay empty. */
export default function MemberDateField({
  legend,
  dayId,
  maxDay,
  day,
  month,
  year,
  onChange,
  children
}: MemberDateFieldProps) {
  const { t } = useI18n()
  const parts = [
    { part: 'day', id: dayId, min: 1, max: maxDay, value: day },
    { part: 'month', id: undefined, min: 1, max: 12, value: month },
    { part: 'year', id: undefined, min: 1000, max: 9999, value: year }
  ] as const
  return (
    <Fieldset legend={legend} className='[&>legend]:pb-1'>
      <div className='grid grid-cols-3 gap-3'>
        {parts.map(({ part, ...input }) => (
          <Input
            key={part}
            {...input}
            type='number'
            step='1'
            label={t(part)}
            placeholder={t(part)}
            onChange={(e) => onChange(part, e.target.value)}
            fieldClassName='[&>label]:sr-only'
          />
        ))}
      </div>
      {children}
    </Fieldset>
  )
}
