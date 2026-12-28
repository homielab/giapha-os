// When to remind the person of the desktop app to back up: the family tree is in one file
// on one device, so a lost device is a lost tree.

/** What the device remembers between backups. Days are `YYYY-MM-DD`, the device's date. */
export interface BackupLog {
  /** The day of the last full backup saved on this device. */
  lastBackup: string | null
  /** The days the family tree was changed on since then. */
  changedDays: string[]
}

export const EMPTY_BACKUP_LOG: BackupLog = { lastBackup: null, changedDays: [] }

/** Days with changes after which the reminder shows. */
export const REMIND_AFTER_DAYS = 7

const DAY = /^\d{4}-\d{2}-\d{2}$/

export const isoDay = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

/** The stored log; anything unreadable is an empty one. */
export function parseBackupLog(text: string | null | undefined): BackupLog {
  if (!text) return EMPTY_BACKUP_LOG
  try {
    const value: unknown = JSON.parse(text)
    if (typeof value !== 'object' || value === null) return EMPTY_BACKUP_LOG
    const { lastBackup, changedDays } = value as Record<string, unknown>
    return {
      lastBackup:
        typeof lastBackup === 'string' && DAY.test(lastBackup)
          ? lastBackup
          : null,
      changedDays: Array.isArray(changedDays)
        ? [
            ...new Set(
              changedDays.filter(
                (day): day is string => typeof day === 'string' && DAY.test(day)
              )
            )
          ]
        : []
    }
  } catch {
    return EMPTY_BACKUP_LOG
  }
}

/** The log after a change made on `day`; the same log when that day is counted already. */
export function withChange(log: BackupLog, day: string): BackupLog {
  return log.changedDays.includes(day)
    ? log
    : { ...log, changedDays: [...log.changedDays, day] }
}

/** The log after a full backup was saved on `day`. */
export const afterBackup = (day: string): BackupLog => ({
  lastBackup: day,
  changedDays: []
})

/** "Remind me later": the count of days starts again, the last backup stays. */
export const postponed = (log: BackupLog): BackupLog => ({
  ...log,
  changedDays: []
})

export const backupDue = (log: BackupLog) =>
  log.changedDays.length >= REMIND_AFTER_DAYS
