import { beforeAll, describe, expect, test } from 'bun:test'

import { SCHEMA, type ColumnType, type Table } from '@/core'

import { bunSqliteDriver } from '../local/bunSqliteDriver'
import { migrate } from '../local/migrate'
import { openPostgres } from '../testing/postgres'
import {
  describeSchema,
  schemaDifferences,
  SQLITE_TYPES,
  type SchemaShape
} from './schemaParity'

// The database is written by hand twice, Postgres (docs/schema.sql + docs/migrations) and
// SQLite (connectors/local/migrations), and described once more in core/schema.ts. This
// test builds both databases and fails when the three do not have the same tables and
// columns: a database change needs a migration on each side and a line in core/schema.ts.

/** Tables only the web version has: accounts, sign-up approval, its own migration log. */
const CLOUD_ONLY = ['profiles', 'user_approval_requests', 'app_migrations']

const POSTGRES_TYPES: Record<string, ColumnType> = {
  uuid: 'uuid',
  text: 'text',
  int2: 'integer',
  int4: 'integer',
  bool: 'boolean',
  jsonb: 'json',
  timestamptz: 'timestamp',
  date: 'date'
}
const ON_DELETE: Record<string, string> = {
  c: 'cascade',
  n: 'set null',
  CASCADE: 'cascade',
  'SET NULL': 'set null'
}

type Records = Record<string, string | number | boolean | null>[]

async function postgresShape(): Promise<SchemaShape> {
  const db = await openPostgres()
  try {
    const rows = async (sql: string) => (await db.query(sql)).rows as Records
    const shape: SchemaShape = {}
    const table = (name: unknown) =>
      (shape[String(name)] ??= { columns: {}, primaryKey: [] })

    const enums: Record<string, string[]> = {}
    for (const row of await rows(
      `SELECT t.typname, e.enumlabel FROM pg_enum e JOIN pg_type t ON t.oid = e.enumtypid
       ORDER BY t.typname, e.enumsortorder`
    )) {
      ;(enums[String(row.typname)] ??= []).push(String(row.enumlabel))
    }
    for (const row of await rows(
      `SELECT table_name, column_name, udt_name FROM information_schema.columns
       WHERE table_schema = 'public' ORDER BY table_name, ordinal_position`
    )) {
      const type = String(row.udt_name)
      const values = enums[type]
      // Nullability is not compared: the oldest tables allow an empty created_at, which the
      // app never writes.
      table(row.table_name).columns[String(row.column_name)] = values
        ? { type: 'text', values }
        : { type: POSTGRES_TYPES[type] ?? type }
    }
    for (const row of await rows(
      `SELECT c.conrelid::regclass::text AS table_name, a.attname
       FROM pg_constraint c
       JOIN unnest(c.conkey) WITH ORDINALITY AS k(attnum, position) ON true
       JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = k.attnum
       WHERE c.contype = 'p' AND c.connamespace = 'public'::regnamespace
       ORDER BY 1, k.position`
    )) {
      ;(table(row.table_name).primaryKey as string[]).push(String(row.attname))
    }
    for (const row of await rows(
      `SELECT c.conrelid::regclass::text AS table_name, a.attname,
              f.relname AS target, c.confdeltype
       FROM pg_constraint c
       JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = c.conkey[1]
       JOIN pg_class f ON f.oid = c.confrelid
       WHERE c.contype = 'f' AND c.connamespace = 'public'::regnamespace
         AND f.relnamespace = 'public'::regnamespace`
    )) {
      // A reference to an account has no twin on the device.
      if (CLOUD_ONLY.includes(String(row.target))) continue
      const action = String(row.confdeltype)
      table(row.table_name).columns[String(row.attname)].references =
        `${row.target} ${ON_DELETE[action] ?? action}`
    }
    for (const name of CLOUD_ONLY) delete shape[name]
    return shape
  } finally {
    await db.close()
  }
}

async function sqliteShape(): Promise<SchemaShape> {
  const driver = bunSqliteDriver()
  try {
    await migrate(driver)
    const shape: SchemaShape = {}
    const tables = await driver.query(
      `SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite\\_%' ESCAPE '\\'`,
      []
    )
    for (const { name } of tables) {
      const table: SchemaShape[string] = { columns: {}, primaryKey: [] }
      const columns = await driver.query(
        `SELECT name, type, "notnull", pk FROM pragma_table_info(?) ORDER BY cid`,
        [name]
      )
      for (const column of columns) {
        table.columns[String(column.name)] = {
          type: String(column.type),
          nullable: column.notnull === 0
        }
      }
      table.primaryKey = columns
        .filter((column) => Number(column.pk) > 0)
        .sort((a, b) => Number(a.pk) - Number(b.pk))
        .map((column) => String(column.name))
      for (const key of await driver.query(
        `SELECT "from", "table", on_delete FROM pragma_foreign_key_list(?)`,
        [name]
      )) {
        const action = String(key.on_delete)
        table.columns[String(key.from)].references =
          `${key.table} ${ON_DELETE[action] ?? action}`
      }
      shape[String(name)] = table
    }
    return shape
  } finally {
    driver.close()
  }
}

describe('schema parity', () => {
  let postgres: SchemaShape
  let sqlite: SchemaShape
  beforeAll(async () => {
    ;[postgres, sqlite] = await Promise.all([postgresShape(), sqliteShape()])
  })

  const schema: Record<string, Table> = SCHEMA

  test('Postgres has the tables and columns of core/schema.ts', () => {
    expect(
      schemaDifferences(
        ['core/schema.ts', describeSchema(schema)],
        ['Postgres (docs/schema.sql + docs/migrations)', postgres]
      )
    ).toEqual([])
  })

  test('SQLite has the tables and columns of core/schema.ts', () => {
    expect(
      schemaDifferences(
        [
          'core/schema.ts',
          describeSchema(schema, (kind) => SQLITE_TYPES[kind])
        ],
        ['SQLite (connectors/local/migrations)', sqlite]
      )
    ).toEqual([])
  })

  // Each case removes one column from one side, the way a forgotten migration would.
  const without = (shape: SchemaShape, table: string, column: string) => {
    const columns = { ...shape[table].columns }
    delete columns[column]
    return { ...shape, [table]: { ...shape[table], columns } }
  }
  const core = () => describeSchema(schema)

  test('a column missing from Postgres is named', () => {
    expect(
      schemaDifferences(
        ['core/schema.ts', core()],
        ['Postgres', without(postgres, 'persons', 'burial_place')]
      )
    ).toEqual([
      'column persons.burial_place is in core/schema.ts but not in Postgres'
    ])
  })

  test('a column missing from SQLite is named', () => {
    expect(
      schemaDifferences(
        [
          'core/schema.ts',
          describeSchema(schema, (kind) => SQLITE_TYPES[kind])
        ],
        ['SQLite', without(sqlite, 'gallery_items', 'hall_id')]
      )
    ).toEqual([
      'column gallery_items.hall_id is in core/schema.ts but not in SQLite'
    ])
  })

  test('a column missing from core/schema.ts is named', () => {
    expect(
      schemaDifferences(
        ['core/schema.ts', without(core(), 'custom_events', 'recurrence')],
        ['Postgres', postgres]
      )
    ).toEqual([
      'column custom_events.recurrence is in Postgres but not in core/schema.ts'
    ])
  })

  test('a missing table, another type, key or reference is named', () => {
    const changed = core()
    delete changed.family_settings
    changed.persons.columns.birth_year.type = 'text'
    changed.gallery_item_persons.primaryKey = ['person_id']
    changed.gallery_items.columns.hall_id.references = 'ancestral_halls cascade'
    changed.persons.columns.gender.values = ['male', 'female']
    expect(
      schemaDifferences(['core/schema.ts', changed], ['Postgres', postgres])
    ).toEqual([
      'column persons.gender: values is ["male","female"] in core/schema.ts and ["male","female","other"] in Postgres',
      'column persons.birth_year: type is "text" in core/schema.ts and "integer" in Postgres',
      'column gallery_items.hall_id: references is "ancestral_halls cascade" in core/schema.ts and "ancestral_halls set null" in Postgres',
      'table gallery_item_persons: primary key is ["person_id"] in core/schema.ts and ["gallery_item_id","person_id"] in Postgres',
      'table family_settings is in Postgres but not in core/schema.ts'
    ])
  })
})
