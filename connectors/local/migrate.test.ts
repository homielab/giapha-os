import { afterEach, describe, expect, test } from 'bun:test'

import { LOCAL_USER_ID } from '@/core'

import { bunSqliteDriver } from './bunSqliteDriver'
import { migrate, schemaVersion } from './migrate'
import { MIGRATIONS } from './migrations'

const ID = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const OLD = '2000-01-01T00:00:00.000Z'

let driver: ReturnType<typeof bunSqliteDriver>
const open = () => (driver = bunSqliteDriver())
afterEach(() => driver.close())

const one = async (sql: string) => (await driver.query(sql, []))[0]
const person = (n: number) =>
  driver.query(
    `INSERT INTO persons (id, full_name, gender, updated_at) VALUES (?, ?, 'male', ?)`,
    [ID(n), `Person ${n}`, OLD]
  )

describe('migrate', () => {
  test('runs every migration once and records the version', async () => {
    open()
    expect(await schemaVersion(driver)).toBe(0)
    expect(await migrate(driver)).toBe(MIGRATIONS.length)
    expect(await schemaVersion(driver)).toBe(MIGRATIONS.length)
    // A second start has nothing to do; running a migration again would fail.
    expect(await migrate(driver)).toBe(MIGRATIONS.length)
    expect(await one('SELECT COUNT(*) AS n FROM family_settings')).toEqual({
      n: 1
    })
  })

  test('applies only the migrations a database has not run', async () => {
    open()
    await migrate(driver, [['CREATE TABLE a (id INTEGER)']])
    await migrate(driver, [
      ['CREATE TABLE a (id INTEGER)'],
      ['ALTER TABLE a ADD COLUMN name TEXT']
    ])
    expect(await schemaVersion(driver)).toBe(2)
    await driver.query(`INSERT INTO a (id, name) VALUES (1, 'x')`, [])
  })

  test('a failing migration changes nothing', async () => {
    open()
    const broken = [
      ['CREATE TABLE a (id INTEGER)', 'CREATE TABLE a (id INTEGER)']
    ]
    await expect(migrate(driver, broken)).rejects.toThrow()
    expect(await schemaVersion(driver)).toBe(0)
    expect(
      await one(`SELECT COUNT(*) AS n FROM sqlite_master WHERE name = 'a'`)
    ).toEqual({ n: 0 })
  })

  test('refuses a database written by a newer app', async () => {
    open()
    await driver.query(`PRAGMA user_version = ${MIGRATIONS.length + 1}`, [])
    await expect(migrate(driver)).rejects.toThrow(/version/)
  })
})

describe('the SQLite schema', () => {
  test('updated_at moves on an update that does not set it', async () => {
    open()
    await migrate(driver)
    await person(1)
    await driver.query(`UPDATE persons SET note = 'x' WHERE id = ?`, [ID(1)])
    const touched = await one('SELECT updated_at FROM persons')
    expect(String(touched.updated_at)).toMatch(
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/
    )
    expect(touched.updated_at).not.toBe(OLD)

    // The gateway sets it itself: that value is kept.
    const set = '2001-02-03T04:05:06.007Z'
    await driver.query(`UPDATE persons SET updated_at = ? WHERE id = ?`, [
      set,
      ID(1)
    ])
    expect(await one('SELECT updated_at FROM persons')).toEqual({
      updated_at: set
    })
  })

  test('deleting a member removes what belongs to them', async () => {
    open()
    await migrate(driver)
    await person(1)
    await person(2)
    await driver.batch([
      {
        sql: `INSERT INTO relationships (id, type, person_a, person_b) VALUES (?, 'marriage', ?, ?)`,
        params: [ID(3), ID(1), ID(2)]
      },
      {
        sql: `INSERT INTO person_details_private (person_id) VALUES (?)`,
        params: [ID(1)]
      },
      {
        sql: `INSERT INTO ancestral_halls (id, name) VALUES (?, 'Hall')`,
        params: [ID(4)]
      },
      {
        sql: `INSERT INTO gallery_items (id, title, image_url, hall_id) VALUES (?, 't', 'u', ?)`,
        params: [ID(5), ID(4)]
      },
      {
        sql: `INSERT INTO gallery_item_persons (gallery_item_id, person_id) VALUES (?, ?)`,
        params: [ID(5), ID(1)]
      }
    ])
    await driver.query('DELETE FROM persons WHERE id = ?', [ID(1)])
    await driver.query('DELETE FROM ancestral_halls', [])
    for (const table of [
      'relationships',
      'person_details_private',
      'gallery_item_persons'
    ]) {
      expect(await one(`SELECT COUNT(*) AS n FROM ${table}`)).toEqual({ n: 0 })
    }
    // A photo outlives its hall.
    expect(await one('SELECT hall_id FROM gallery_items')).toEqual({
      hall_id: null
    })
  })

  test('rows written without a user belong to the local user', async () => {
    open()
    await migrate(driver)
    await driver.query(
      `INSERT INTO custom_events (id, name, event_date) VALUES (?, 'e', '2026-01-01')`,
      [ID(1)]
    )
    expect(
      await one('SELECT created_by, recurrence FROM custom_events')
    ).toEqual({ created_by: LOCAL_USER_ID, recurrence: 'none' })
  })

  test.each([
    [
      `INSERT INTO persons (id, full_name, gender) VALUES ('a', 'n', 'unknown')`
    ],
    [
      `INSERT INTO persons (id, full_name, gender, is_deceased) VALUES ('a', 'n', 'male', 2)`
    ],
    [
      `INSERT INTO persons (id, full_name, gender, birth_year) VALUES ('a', 'n', 'male', 'x')`
    ],
    [
      `INSERT INTO custom_events (id, name, event_date, recurrence) VALUES ('a', 'n', '2026-01-01', 'daily')`
    ],
    [`INSERT INTO ancestral_halls (id, name) VALUES ('a', '')`],
    [
      `INSERT INTO ancestral_halls (id, name, milestones) VALUES ('a', 'n', '{}')`
    ],
    [`INSERT INTO family_settings (id) VALUES (2)`]
  ])('refuses %s', async (sql) => {
    open()
    await migrate(driver)
    await expect(driver.query(sql, [])).rejects.toThrow()
  })
})
