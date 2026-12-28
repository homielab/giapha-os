import { useSyncExternalStore } from 'react'

import {
  afterBackup,
  EMPTY_BACKUP_LOG,
  isoDay,
  parseBackupLog,
  postponed,
  withChange,
  type BackupLog
} from '@/core/backup/reminder'

import { backupLogKey, currentTree } from './trees'

// The backup reminder's memory on this device (core/backup/reminder.ts), kept by the web
// view beside the language choice, one per family tree. It is a reminder only: losing it
// loses no data.

const listeners = new Set<() => void>()
let seen: { key: string; text: string | null; log: BackupLog } | undefined

function read(): BackupLog {
  const key = backupLogKey(currentTree())
  let text: string | null = null
  try {
    text = window.localStorage.getItem(key)
  } catch {
    // No storage: no reminder.
  }
  // The same object for the same stored text, as useSyncExternalStore needs.
  if (seen?.key !== key || seen.text !== text) {
    seen = { key, text, log: parseBackupLog(text) }
  }
  return seen.log
}

function write(log: BackupLog) {
  if (log === read()) return
  try {
    window.localStorage.setItem(
      backupLogKey(currentTree()),
      JSON.stringify(log)
    )
  } catch {
    return
  }
  listeners.forEach((listener) => listener())
}

/** The family tree was changed just now. */
export const noteChange = () => write(withChange(read(), isoDay(new Date())))
/** A full backup was saved just now. */
export const noteBackup = () => write(afterBackup(isoDay(new Date())))
export const remindLater = () => write(postponed(read()))

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const useBackupLog = () =>
  useSyncExternalStore(subscribe, read, () => EMPTY_BACKUP_LOG)
