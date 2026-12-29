'use client'

import { CalendarPlusIcon, DownloadIcon } from '@homielab/vui-react/icons'
import { useState, useSyncExternalStore } from 'react'

import { usePopupMenu } from '@/hooks/usePopupMenu'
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
  /** Starts with the panel shown. */
  defaultOpen?: boolean
}

/**
 * "Add to calendar": one button whose panel says what the file holds, asks
 * when to be reminded and saves the .ics file.
 */
export default function CalendarExportMenu({
  persons,
  customEvents,
  defaultOpen = false
}: CalendarExportMenuProps) {
  const { t } = useI18n()
  const {
    isOpen,
    close,
    toggle,
    containerRef,
    buttonRef,
    menuId,
    buttonProps
  } = usePopupMenu(defaultOpen)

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
    close()
    buttonRef.current?.focus()
  }

  return (
    <div ref={containerRef} className='relative flex-1 sm:flex-none'>
      <button
        type='button'
        ref={buttonRef}
        {...buttonProps}
        onClick={toggle}
        className='vui-btn w-full whitespace-nowrap'
        data-variant='secondary'>
        <CalendarPlusIcon className='size-5' aria-hidden='true' />
        <span>{t('addToCalendar')}</span>
      </button>
      {isOpen && (
        <div
          id={menuId}
          className='vui-menu absolute top-full right-0 z-50 mt-2 flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-3 p-4'>
          <p className='text-small text-ink-muted'>{t('addToCalendarHint')}</p>
          <label className='flex flex-col gap-1 text-sm text-ink'>
            <span>{t('icsRemindLabel')}</span>
            <span className='vui-select-wrap'>
              <select
                value={remindDays}
                onChange={(e) => {
                  const days = Number(e.target.value)
                  setRemindChoice(days)
                  writeIcsRemind(days)
                }}
                className='vui-select w-full text-sm'>
                {ICS_REMIND_CHOICES.map((days) => (
                  <option key={days} value={days}>
                    {days === 0
                      ? t('icsRemindNone')
                      : t('icsRemindDays', { days })}
                  </option>
                ))}
              </select>
            </span>
          </label>
          <button
            type='button'
            onClick={handleDownload}
            className='vui-btn w-full'
            data-variant='secondary'>
            <DownloadIcon className='size-5' aria-hidden='true' />
            <span>{t('downloadCalendarFile')}</span>
          </button>
          <p className='text-small text-ink-muted'>
            {t('addToCalendarUntil', { year: icsLastYear() })}
          </p>
        </div>
      )}
    </div>
  )
}
