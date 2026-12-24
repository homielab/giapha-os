import { Database } from 'bun:sqlite'

import type { SqlDriver, SqlValue } from './driver'

/** The driver on bun:sqlite, for tests and scripts run with bun; never part of the app bundle. */
export function bunSqliteDriver(
  path = ':memory:'
): SqlDriver & { close(): void } {
  const db = new Database(path)
  db.run('PRAGMA foreign_keys = ON')
  db.run('PRAGMA case_sensitive_like = ON')
  return {
    async query(sql, params) {
      const statement = db.prepare(sql)
      try {
        return statement.all(...params) as Record<string, SqlValue>[]
      } finally {
        statement.finalize()
      }
    },
    async batch(statements) {
      db.transaction(() => {
        for (const { sql, params = [] } of statements) db.run(sql, [...params])
      })()
    },
    close: () => db.close()
  }
}
