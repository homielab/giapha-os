'use client'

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
    <div
      role='status'
      className='vui-alert mx-auto mt-4 w-[calc(100%-2rem)] max-w-5xl print:hidden'
      data-tone='warning'>
      <div className='flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
        <div>
          <p className='font-semibold text-ink'>{t('backupReminderTitle')}</p>
          <p className='vui-alert-text text-sm'>
            {t('backupReminderText', {
              days: log.changedDays.length,
              last: log.lastBackup
                ? displayDay(log.lastBackup)
                : t('backupReminderNever')
            })}
          </p>
        </div>
        <div className='flex shrink-0 gap-2'>
          <button
            type='button'
            onClick={remindLater}
            className='vui-btn'
            data-variant='ghost'
            data-size='sm'>
            {t('backupReminderLater')}
          </button>
          <Link
            href='/dashboard/data'
            className='vui-btn'
            data-variant='primary'
            data-size='sm'>
            {t('backupReminderAction')}
          </Link>
        </div>
      </div>
    </div>
  )
}
