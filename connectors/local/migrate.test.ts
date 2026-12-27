import { afterEach, describe, expect, test } from 'bun:test'

import { LOCAL_USER_ID } from '@/core'

import { bunSqliteDriver } from './bunSqliteDriver'
import type { SqlDriver } from './driver'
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

describe('a migration that rebuilds a table others refer to', () => {
  const FIRST = [
    'CREATE TABLE parent (id TEXT PRIMARY KEY NOT NULL, name TEXT)',
    'CREATE TABLE owned (id TEXT PRIMARY KEY, parent_id TEXT NOT NULL REFERENCES parent(id) ON DELETE CASCADE)',
    'CREATE TABLE linked (id TEXT PRIMARY KEY, parent_id TEXT REFERENCES parent(id) ON DELETE SET NULL)'
  ]
  /** Makes `name` required: SQLite can only do that by rebuilding the table. */
  const REBUILD = [
    'CREATE TABLE new_parent (id TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL)',
    'INSERT INTO new_parent SELECT id, name FROM parent',
    'DROP TABLE parent',
    'ALTER TABLE new_parent RENAME TO parent'
  ]
  const ROWS = {
    parent: [
      { id: 'p1', name: 'one' },
      { id: 'p2', name: 'two' }
    ],
    owned: [
      { id: 'o1', parent_id: 'p1' },
      { id: 'o2', parent_id: 'p2' }
    ],
    linked: [
      { id: 'l1', parent_id: 'p1' },
      { id: 'l2', parent_id: null }
    ]
  }

  async function filled() {
    open()
    await migrate(driver, [FIRST])
    await driver.batch(
      Object.entries(ROWS).flatMap(([table, rows]) =>
        rows.map((row) => ({
          sql: `INSERT INTO ${table} VALUES (?, ?)`,
          params: Object.values(row)
        }))
      )
    )
  }
  const rows = async () => ({
    parent: await driver.query('SELECT * FROM parent ORDER BY id', []),
    owned: await driver.query('SELECT * FROM owned ORDER BY id', []),
    linked: await driver.query('SELECT * FROM linked ORDER BY id', [])
  })
  const orphan = () =>
    driver.query(`INSERT INTO owned VALUES ('o9', 'nobody')`, [])

  /** Version 1, every row as it was, and references checked again. */
  async function untouched() {
    expect(await schemaVersion(driver)).toBe(1)
    expect(await rows()).toEqual(ROWS)
    expect(await one('PRAGMA foreign_keys')).toEqual({ foreign_keys: 1 })
    await expect(orphan()).rejects.toThrow()
    expect(
      await driver.query(
        `SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name`,
        []
      )
    ).toEqual([{ name: 'linked' }, { name: 'owned' }, { name: 'parent' }])
  }

  test('keeps the rows that refer to it, and their references', async () => {
    await filled()
    expect(await migrate(driver, [FIRST, { rebuild: REBUILD }])).toBe(2)
    expect(await schemaVersion(driver)).toBe(2)
    expect(await rows()).toEqual(ROWS)

    // The table is the new one, and references are enforced again, on the new table too.
    await expect(
      driver.query(`INSERT INTO parent (id) VALUES ('p3')`, [])
    ).rejects.toThrow()
    await expect(orphan()).rejects.toThrow()
    await driver.query(`DELETE FROM parent WHERE id = 'p1'`, [])
    expect(await rows()).toEqual({
      parent: [ROWS.parent[1]],
      owned: [ROWS.owned[1]],
      linked: [{ id: 'l1', parent_id: null }, ROWS.linked[1]]
    })
  })

  test('written as a plain migration it would empty them', async () => {
    await filled()
    await migrate(driver, [FIRST, REBUILD])
    expect(await rows()).toEqual({
      parent: ROWS.parent,
      owned: [],
      linked: ROWS.linked.map((row) => ({ ...row, parent_id: null }))
    })
  })

  test('a statement that fails changes nothing', async () => {
    await filled()
    const broken = [...REBUILD, 'CREATE TABLE owned (id TEXT)']
    await expect(
      migrate(driver, [FIRST, { rebuild: broken }])
    ).rejects.toThrow()
    await untouched()
  })

  test('a reference left pointing at nothing changes nothing', async () => {
    await filled()
    const losing = REBUILD.map((sql) =>
      sql.startsWith('INSERT') ? `${sql} WHERE id <> 'p1'` : sql
    )
    await expect(migrate(driver, [FIRST, { rebuild: losing }])).rejects.toThrow(
      /2 broken references/
    )
    await untouched()
  })

  test('is refused by a driver that cannot switch foreign keys off', async () => {
    await filled()
    const stubborn: SqlDriver = {
      batch: (statements) => driver.batch(statements),
      query: async (sql, params) =>
        sql === 'PRAGMA foreign_keys = OFF' ? [] : driver.query(sql, params)
    }
    await expect(
      migrate(stubborn, [FIRST, { rebuild: REBUILD }])
    ).rejects.toThrow(/foreign keys/)
    await untouched()
  })

  /** A driver on which foreign keys cannot be switched on again. */
  const stuckOff = (how: 'fails' | 'ignored'): SqlDriver => ({
    batch: (statements) => driver.batch(statements),
    query: async (sql, params) => {
      if (sql !== 'PRAGMA foreign_keys = ON') return driver.query(sql, params)
      if (how === 'fails') throw new Error('cannot switch on')
      return []
    }
  })

  test.each(['fails', 'ignored'] as const)(
    'a failed rebuild keeps its own error when switching foreign keys on %s',
    async (how) => {
      await filled()
      const broken = [...REBUILD, 'CREATE TABLE owned (id TEXT)']
      const error = await migrate(stuckOff(how), [
        FIRST,
        { rebuild: broken }
      ]).catch((caught: unknown) => caught as Error)
      expect(error).toBeInstanceOf(Error)
      expect((error as Error).message).toContain('Foreign keys stayed off')
      expect((error as Error).message).toContain('owned')
      expect(String(((error as Error).cause as Error).message)).toContain(
        'owned'
      )
      expect(await schemaVersion(driver)).toBe(1)
      expect(await rows()).toEqual(ROWS)
    }
  )

  test.each(['fails', 'ignored'] as const)(
    'a rebuild that went through still reports foreign keys left off when switching on %s',
    async (how) => {
      await filled()
      await expect(
        migrate(stuckOff(how), [FIRST, { rebuild: REBUILD }])
      ).rejects.toThrow(/Foreign keys stayed off after migration 2\.$/)
      expect(await schemaVersion(driver)).toBe(2)
    }
  )

  test('a view naming the table is dropped before and created again after', async () => {
    await filled()
    // The check SQLite makes by default; the one bun ships on macOS skips it.
    await driver.query('PRAGMA legacy_alter_table = OFF', [])
    await driver.query(
      'CREATE VIEW parent_names AS SELECT name FROM parent',
      []
    )
    await expect(
      migrate(driver, [FIRST, { rebuild: REBUILD }])
    ).rejects.toThrow(/parent_names/)
    expect(await schemaVersion(driver)).toBe(1)
    expect(await rows()).toEqual(ROWS)

    const withView = [
      'DROP VIEW parent_names',
      ...REBUILD,
      'CREATE VIEW parent_names AS SELECT name FROM parent'
    ]
    expect(await migrate(driver, [FIRST, { rebuild: withView }])).toBe(2)
    expect(
      await driver.query('SELECT name FROM parent_names ORDER BY name', [])
    ).toEqual([{ name: 'one' }, { name: 'two' }])
    expect(await rows()).toEqual(ROWS)
  })

  test('the next migrations run after it', async () => {
    await filled()
    await migrate(driver, [
      FIRST,
      { rebuild: REBUILD },
      ['ALTER TABLE parent ADD COLUMN note TEXT']
    ])
    expect(await schemaVersion(driver)).toBe(3)
    expect(await one(`SELECT note FROM parent WHERE id = 'p1'`)).toEqual({
      note: null
    })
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
    // As the procedures do: outside the rule that keeps a member with relationships.
    await driver.batch([
      { sql: 'UPDATE database_rules SET enforced = 0 WHERE id = 1' },
      { sql: 'DELETE FROM persons WHERE id = ?', params: [ID(1)] },
      { sql: 'UPDATE database_rules SET enforced = 1 WHERE id = 1' }
    ])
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
