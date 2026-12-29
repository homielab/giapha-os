'use client'

import { Alert } from '@homielab/vui-react/alert'
import { Button } from '@homielab/vui-react/button'
import { buttonProps } from '@homielab/vui-react/vui'
import Link from 'next/link'

import { backupDue } from '@/core/backup/reminder'
import { remindLater, useBackupLog } from '@/lib/app/backupLog'
import { useI18n } from '@/lib/i18n/useI18n'

/** `YYYY-MM-DD` as the day is written in Vietnam. */
export const displayDay = (day: string) => day.split('-').reverse().join('/')

/**
 * The desktop app's reminder to back up, shown on every page once the family tree changed
 * on enough days since the last backup. It goes when a backup is saved, or for a while
 * with "later".
 */
export default function BackupNotice() {
  const { t } = useI18n()
  const log = useBackupLog()
  if (!backupDue(log)) return null
  return (
    <Alert
      live
      tone='accent'
      className='mx-auto mt-4 w-[calc(100%-2rem)] max-w-5xl print:hidden'>
      <div className='flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
        <div>
          <p className='font-semibold text-ink'>{t('backupReminderTitle')}</p>
          <p className='text-sm'>
            {t('backupReminderText', {
              days: log.changedDays.length,
              last: log.lastBackup
                ? displayDay(log.lastBackup)
                : t('backupReminderNever')
            })}
          </p>
        </div>
        <div className='flex shrink-0 gap-2'>
          <Button variant='quiet' size='sm' onClick={remindLater}>
            {t('backupReminderLater')}
          </Button>
          <Link href='/dashboard/data' {...buttonProps({ size: 'sm' })}>
            {t('backupReminderAction')}
          </Link>
        </div>
      </div>
    </Alert>
  )
}
