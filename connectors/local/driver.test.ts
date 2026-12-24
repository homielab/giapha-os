import { afterEach, beforeEach, describe, expect, test } from 'bun:test'

import { bunSqliteDriver } from './bunSqliteDriver'
import { BatchChangesError, type SqlDriver } from './driver'

let driver: SqlDriver & { close(): void }

beforeEach(async () => {
  driver = bunSqliteDriver()
  await driver.batch([
    { sql: 'CREATE TABLE notes (id INTEGER PRIMARY KEY, body TEXT NOT NULL)' },
    { sql: "INSERT INTO notes (id, body) VALUES (1, 'one'), (2, 'two')" }
  ])
})
afterEach(() => driver.close())

const bodies = async () =>
  (await driver.query('SELECT body FROM notes ORDER BY id', [])).map(
    (row) => row.body
  )

describe('a batch', () => {
  test('writes every statement or none', async () => {
    expect(
      driver.batch([
        { sql: "UPDATE notes SET body = 'changed' WHERE id = 1" },
        { sql: 'INSERT INTO notes (id, body) VALUES (3, NULL)' }
      ])
    ).rejects.toThrow()
    expect(await bodies()).toEqual(['one', 'two'])
  })

  test('with a statement that must change a number of rows writes nothing when it changes another', async () => {
    const update = (id: number, changes: number) => ({
      sql: "UPDATE notes SET body = 'changed' WHERE id >= ?",
      params: [id],
      changes
    })
    const failed = await driver
      .batch([{ sql: 'DELETE FROM notes WHERE id = 2' }, update(1, 2)])
      .then(
        () => null,
        (error: unknown) => error
      )
    expect(failed).toBeInstanceOf(BatchChangesError)
    expect(failed).toMatchObject({ index: 1, expected: 2, actual: 1 })
    expect(await bodies()).toEqual(['one', 'two'])

    await driver.batch([update(1, 2), update(3, 0)])
    expect(await bodies()).toEqual(['changed', 'changed'])
  })
})
