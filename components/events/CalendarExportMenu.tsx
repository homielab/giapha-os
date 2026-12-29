'use client'

import { Button } from '@homielab/vui-react/button'
import { CalendarPlusIcon, DownloadIcon } from '@homielab/vui-react/icons'
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@homielab/vui-react/popover'
import { Select } from '@homielab/vui-react/select'
import { useState, useSyncExternalStore } from 'react'

import { useI18n } from '@/lib/i18n/useI18n'
import { vnToday } from '@/utils/dateHelpers'
import type { CustomEventRecord } from '@/utils/eventHelpers'
import {
  buildIcs,
  ICS_REMIND_CHOICES,
  ICS_REMIND_DEFAULT,
  icsLastYear,
  readIcsRemind,
  writeIcsRemind,
  type IcsOptions
} from '@/utils/icsExport'
import { saveFile } from '@/utils/saveFile'

const noopSubscribe = () => () => {}

interface CalendarExportMenuProps {
  persons: IcsOptions['persons']
  customEvents: CustomEventRecord[]
}

/**
 * "Add to calendar": one button whose panel says what the file holds, asks
 * when to be reminded and saves the .ics file.
 */
export default function CalendarExportMenu({
  persons,
  customEvents
}: CalendarExportMenuProps) {
  const { t } = useI18n()
  const [isOpen, setIsOpen] = useState(false)

  const savedRemind = useSyncExternalStore(
    noopSubscribe,
    readIcsRemind,
    () => ICS_REMIND_DEFAULT
  )
  const [remindChoice, setRemindChoice] = useState<number | null>(null)
  const remindDays = remindChoice ?? savedRemind

  const handleDownload = () => {
    const ics = buildIcs({
      persons,
      customEvents,
      t,
      siteUrl: window.location.origin,
      remindDaysBefore: remindDays
    })
    void saveFile(
      new Blob([ics], { type: 'text/calendar;charset=utf-8' }),
      `giapha-events-${vnToday().getFullYear()}-${icsLastYear()}.ics`
    ).catch((error) => console.error('Calendar file not saved:', error))
    setIsOpen(false)
  }

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger
        render={
          <Button
            variant='secondary'
            icon={<CalendarPlusIcon className='block size-5' />}
            className='flex-1 whitespace-nowrap sm:flex-none'>
            {t('addToCalendar')}
          </Button>
        }
      />
      <PopoverContent
        align='end'
        aria-label={t('addToCalendar')}
        className='flex w-80 flex-col gap-3'>
        <p className='text-small text-ink-muted'>{t('addToCalendarHint')}</p>
        <Select
          label={t('icsRemindLabel')}
          value={remindDays}
          onChange={(e) => {
            const days = Number(e.target.value)
            setRemindChoice(days)
            writeIcsRemind(days)
          }}
          fieldClassName='[&>label]:font-normal'>
          {ICS_REMIND_CHOICES.map((days) => (
            <option key={days} value={days}>
              {days === 0 ? t('icsRemindNone') : t('icsRemindDays', { days })}
            </option>
          ))}
        </Select>
        <Button
          variant='secondary'
          icon={<DownloadIcon className='block size-5' />}
          onClick={handleDownload}
          className='w-full'>
          {t('downloadCalendarFile')}
        </Button>
        <p className='text-small text-ink-muted'>
          {t('addToCalendarUntil', { year: icsLastYear() })}
        </p>
      </PopoverContent>
    </Popover>
  )
}
