import sqlite3InitModule from '@sqlite.org/sqlite-wasm'

import { BatchChangesError, type SqlDriver, type SqlValue } from './driver'

/**
 * The driver on SQLite compiled to WebAssembly, with the database in memory: the preview of
 * the app in a browser (`lib/app/source.ts`). Nothing is stored; the shell's driver keeps
 * the family tree in a file on the device.
 */
export async function wasmSqliteDriver(): Promise<
  SqlDriver & { close(): void }
> {
  const sqlite3 = await sqlite3InitModule()
  const db = new sqlite3.oo1.DB(':memory:')
  db.exec('PRAGMA foreign_keys = ON')
  db.exec('PRAGMA case_sensitive_like = ON')

  const run = (sql: string, params: readonly SqlValue[]) =>
    db.exec({
      sql,
      // An empty list is refused for a statement without parameters.
      ...(params.length ? { bind: [...params] } : {}),
      rowMode: 'object',
      returnValue: 'resultRows'
    }) as Record<string, SqlValue>[]

  return {
    async query(sql, params) {
      return run(sql, params)
    },
    async batch(statements) {
      db.transaction(() => {
        statements.forEach(({ sql, params = [], changes }, index) => {
          run(sql, params)
          if (changes !== undefined && db.changes() !== changes) {
            throw new BatchChangesError(index, changes, db.changes())
          }
        })
      })
    },
    close: () => db.close()
  }
}
