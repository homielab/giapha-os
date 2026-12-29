'use client'

import { CalendarIcon, MoonIcon, SunIcon } from '@homielab/vui-react/icons'

import { useI18n } from '@/lib/i18n/useI18n'
import { hasLeapMonth } from '@/utils/memberFormHelpers'

export type EventDateMode = 'solar' | 'lunar'

interface EventDateFieldsProps {
  dateMode: EventDateMode
  onToggleMode: () => void
  eventDate: string
  onEventDateChange: (value: string) => void
  lunarDay: number | ''
  lunarMonth: number | ''
  lunarYear: number | ''
  lunarLeap: boolean
  onLunarDayChange: (value: number | '') => void
  onLunarMonthChange: (value: number | '') => void
  onLunarYearChange: (value: number | '') => void
  onLunarLeapChange: (value: boolean) => void
  /** Solar date (YYYY-MM-DD) of the lunar date, null while it has none. */
  lunarSolarDate: string | null
  lunarConvertError: string | null
}

export default function EventDateFields({
  dateMode,
  onToggleMode,
  eventDate,
  onEventDateChange,
  lunarDay,
  lunarMonth,
  lunarYear,
  lunarLeap,
  onLunarDayChange,
  onLunarMonthChange,
  onLunarYearChange,
  onLunarLeapChange,
  lunarSolarDate,
  lunarConvertError
}: EventDateFieldsProps) {
  const { t } = useI18n()
  return (
    <div
      className='vui-field'
      data-invalid={lunarConvertError ? '' : undefined}>
      <div className='flex items-center justify-between gap-2'>
        <label
          id='custom-event-date-label'
          htmlFor={
            dateMode === 'solar'
              ? 'custom-event-date'
              : 'custom-event-lunar-day'
          }
          className='vui-label'>
          {t('eventDate')} <span className='vui-required'>*</span>
        </label>
        <button
          type='button'
          onClick={onToggleMode}
          className='vui-btn'
          data-variant='quiet'
          data-size='sm'>
          {dateMode === 'solar' ? (
            <>
              <MoonIcon className='size-4' aria-hidden='true' />
              {t('enterLunar')}
            </>
          ) : (
            <>
              <SunIcon className='size-4' aria-hidden='true' />
              {t('enterSolar')}
            </>
          )}
        </button>
      </div>

      {dateMode === 'solar' ? (
        <div className='relative'>
          <CalendarIcon
            className='pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-muted'
            aria-hidden='true'
          />
          <input
            id='custom-event-date'
            required
            type='date'
            className='vui-input w-full pl-9'
            value={eventDate}
            onChange={(e) => onEventDateChange(e.target.value)}
          />
        </div>
      ) : (
        <div className='space-y-3'>
          <div
            role='group'
            aria-labelledby='custom-event-date-label'
            className='grid grid-cols-3 gap-3'>
            <input
              id='custom-event-lunar-day'
              type='number'
              aria-label={t('day')}
              aria-invalid={lunarConvertError ? true : undefined}
              aria-describedby={
                lunarConvertError ? 'custom-event-lunar-error' : undefined
              }
              placeholder={t('day')}
              min='1'
              max='30'
              value={lunarDay}
              onChange={(e) =>
                onLunarDayChange(e.target.value ? Number(e.target.value) : '')
              }
              className='vui-input w-full'
            />
            <input
              type='number'
              aria-label={t('month')}
              aria-invalid={lunarConvertError ? true : undefined}
              aria-describedby={
                lunarConvertError ? 'custom-event-lunar-error' : undefined
              }
              placeholder={t('month')}
              min='1'
              max='12'
              value={lunarMonth}
              onChange={(e) =>
                onLunarMonthChange(e.target.value ? Number(e.target.value) : '')
              }
              className='vui-input w-full'
            />
            <input
              type='number'
              aria-label={t('year')}
              aria-invalid={lunarConvertError ? true : undefined}
              aria-describedby={
                lunarConvertError ? 'custom-event-lunar-error' : undefined
              }
              placeholder={t('year')}
              value={lunarYear}
              onChange={(e) =>
                onLunarYearChange(e.target.value ? Number(e.target.value) : '')
              }
              className='vui-input w-full'
            />
          </div>
          {hasLeapMonth(lunarMonth, lunarYear) && (
            <label className='vui-check text-sm'>
              <input
                type='checkbox'
                checked={lunarLeap}
                onChange={(e) => onLunarLeapChange(e.target.checked)}
                className='vui-checkbox'
              />
              {t('lunarLeapMonth')}
            </label>
          )}
          {lunarConvertError && (
            <p id='custom-event-lunar-error' role='alert' className='vui-hint'>
              {lunarConvertError}
            </p>
          )}
          {lunarSolarDate && (
            <p className='flex items-center gap-1.5 text-sm text-ink-muted'>
              <SunIcon className='size-4 text-ink-muted' aria-hidden='true' />
              {t('solarDate')}:{' '}
              <span className='font-medium text-ink'>
                {lunarSolarDate.split('-').reverse().join('/')}
              </span>
            </p>
          )}
        </div>
      )}
    </div>
  )
}
