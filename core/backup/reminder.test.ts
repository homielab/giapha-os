import { describe, expect, test } from 'bun:test'

import {
  afterBackup,
  backupDue,
  EMPTY_BACKUP_LOG,
  isoDay,
  parseBackupLog,
  postponed,
  REMIND_AFTER_DAYS,
  withChange,
  type BackupLog
} from './reminder'

const day = (n: number) => isoDay(new Date(2026, 0, n))
const changedOn = (days: number, from = EMPTY_BACKUP_LOG) =>
  Array.from({ length: days }, (_, i) => day(i + 1)).reduce(withChange, from)

describe('backup reminder', () => {
  test('is due after enough days with changes, not before', () => {
    expect(backupDue(changedOn(REMIND_AFTER_DAYS - 1))).toBe(false)
    expect(backupDue(changedOn(REMIND_AFTER_DAYS))).toBe(true)
  })

  test('many changes on one day count once', () => {
    const once = withChange(EMPTY_BACKUP_LOG, day(1))
    expect(withChange(once, day(1))).toBe(once)
    expect(once.changedDays).toHaveLength(1)
  })

  test('a backup starts the count again and is remembered', () => {
    const log = afterBackup(day(9))
    expect(log.lastBackup).toBe(day(9))
    expect(backupDue(log)).toBe(false)
    expect(backupDue(changedOn(REMIND_AFTER_DAYS, log))).toBe(true)
  })

  test('"later" starts the count again and keeps the last backup', () => {
    const due = changedOn(REMIND_AFTER_DAYS, afterBackup(day(1)))
    const later = postponed(due)
    expect(backupDue(later)).toBe(false)
    expect(later.lastBackup).toBe(day(1))
  })

  test('the stored log survives a round trip', () => {
    const log: BackupLog = changedOn(3, afterBackup(day(1)))
    expect(parseBackupLog(JSON.stringify(log))).toEqual(log)
  })

  test('an unreadable stored log is an empty one', () => {
    for (const text of [null, '', 'x', '[]', '7', '{"changedDays":"no"}']) {
      expect(parseBackupLog(text)).toEqual(EMPTY_BACKUP_LOG)
    }
    expect(
      parseBackupLog(
        JSON.stringify({
          lastBackup: 'soon',
          changedDays: [day(1), 5, 'x', day(1)]
        })
      )
    ).toEqual({ lastBackup: null, changedDays: [day(1)] })
  })
})
