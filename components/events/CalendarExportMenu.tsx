'use client'

import { Button } from '@homielab/vui-react/button'
import { CalendarPlusIcon } from '@homielab/vui-react/icons'

import type { CalendarExportMenuProps } from '@/components/events/CalendarExportPanel'
import LazyPopup from '@/components/layout/LazyPopup'
import { calendarExportPanel } from '@/components/lazyParts'
import { useI18n } from '@/lib/i18n/useI18n'

/**
 * "Add to calendar": one button whose panel says what the file holds, asks
 * when to be reminded and saves the .ics file.
 */
export default function CalendarExportMenu(props: CalendarExportMenuProps) {
  const { t } = useI18n()
  return (
    <LazyPopup
      part={calendarExportPanel}
      props={props}
      popup='dialog'
      label={t('addToCalendar')}
      trigger={(loading) => (
        <Button
          variant='secondary'
          loading={loading}
          icon={<CalendarPlusIcon className='block size-5' />}
          className='flex-1 whitespace-nowrap sm:flex-none'>
          {t('addToCalendar')}
        </Button>
      )}
    />
  )
}
