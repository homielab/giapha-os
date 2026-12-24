import { Database } from 'bun:sqlite'

import { BatchChangesError, type SqlDriver, type SqlValue } from './driver'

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
        statements.forEach(({ sql, params = [], changes }, index) => {
          const done = db.run(sql, [...params])
          if (changes !== undefined && done.changes !== changes) {
            throw new BatchChangesError(index, changes, done.changes)
          }
        })
      })()
    },
    close: () => db.close()
  }
}
