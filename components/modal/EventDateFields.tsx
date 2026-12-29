'use client'

import { Button } from '@homielab/vui-react/button'
import { Checkbox } from '@homielab/vui-react/checkbox'
import { Fieldset } from '@homielab/vui-react/fieldset'
import { CalendarIcon, MoonIcon, SunIcon } from '@homielab/vui-react/icons'
import { Input } from '@homielab/vui-react/input'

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
  const parts = [
    {
      id: 'custom-event-lunar-day',
      label: t('day'),
      min: 1,
      max: 30,
      value: lunarDay,
      onValue: onLunarDayChange
    },
    {
      id: 'custom-event-lunar-month',
      label: t('month'),
      min: 1,
      max: 12,
      value: lunarMonth,
      onValue: onLunarMonthChange
    },
    {
      id: 'custom-event-lunar-year',
      label: t('year'),
      value: lunarYear,
      onValue: onLunarYearChange
    }
  ]
  return (
    // A grid whose first row holds the label and the button that changes the calendar;
    // the field's own box is `contents`, so its parts are cells of this grid.
    <div className='grid grid-cols-[1fr_auto] items-center gap-x-2 gap-y-1'>
      <Button
        variant='quiet'
        size='sm'
        onClick={onToggleMode}
        className='col-start-2 row-start-1'
        icon={
          dateMode === 'solar' ? (
            <MoonIcon className='block size-4' />
          ) : (
            <SunIcon className='block size-4' />
          )
        }>
        {dateMode === 'solar' ? t('enterLunar') : t('enterSolar')}
      </Button>

      {dateMode === 'solar' ? (
        <>
          <CalendarIcon
            className='pointer-events-none z-10 col-start-1 row-start-2 ml-3 size-4 self-center text-ink-muted'
            aria-hidden='true'
          />
          <Input
            id='custom-event-date'
            label={t('eventDate')}
            required
            type='date'
            className='col-span-2 col-start-1 row-start-2 pl-9'
            fieldClassName='contents [&>.vui-hint]:col-span-2'
            value={eventDate}
            onChange={(e) => onEventDateChange(e.target.value)}
          />
        </>
      ) : (
        <Fieldset
          legend={
            <>
              {t('eventDate')}{' '}
              <span className='vui-required' aria-hidden='true'>
                *
              </span>
            </>
          }
          error={
            lunarConvertError && (
              <span id='custom-event-lunar-error'>{lunarConvertError}</span>
            )
          }
          className='contents [&>.vui-hint]:col-span-2 [&>legend]:col-start-1 [&>legend]:row-start-1 [&>legend]:p-0'>
          <div className='col-span-2 flex flex-col gap-3'>
            <div className='grid grid-cols-3 gap-3'>
              {parts.map(({ onValue, ...input }) => (
                <Input
                  key={input.id}
                  {...input}
                  type='number'
                  placeholder={input.label}
                  aria-invalid={lunarConvertError ? true : undefined}
                  aria-describedby={
                    lunarConvertError ? 'custom-event-lunar-error' : undefined
                  }
                  onChange={(e) =>
                    onValue(e.target.value ? Number(e.target.value) : '')
                  }
                  fieldClassName='[&>label]:sr-only'
                />
              ))}
            </div>
            {hasLeapMonth(lunarMonth, lunarYear) && (
              <Checkbox
                label={t('lunarLeapMonth')}
                checked={lunarLeap}
                onChange={(e) => onLunarLeapChange(e.target.checked)}
                fieldClassName='text-sm'
              />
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
        </Fieldset>
      )}
    </div>
  )
}
