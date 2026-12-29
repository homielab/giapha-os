import type { PGlite } from '@electric-sql/pglite'
import { beforeAll, describe, expect, test } from 'bun:test'

import { SCHEMA, type ColumnType, type Table } from '@/core'

import { bunSqliteDriver } from '../local/bunSqliteDriver'
import { migrate } from '../local/migrate'
import {
  openPostgres,
  POSTGRES_TIMEOUT_MS,
  type PostgresSources
} from '../testing/postgres'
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
/** SQLite tables with no twin: the switch of the database rules (Postgres uses its roles). */
const LOCAL_ONLY = ['database_rules']

const POSTGRES_TYPES: Record<string, ColumnType> = {
  uuid: 'uuid',
  text: 'text',
  int2: 'integer',
  int4: 'integer',
  int8: 'integer',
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

/**
 * The tables of a Postgres database. `whole` is for comparing two Postgres databases: the
 * web-only tables stay, with the references to them and whether a column may be empty.
 */
async function postgresShape(db: PGlite, whole = false): Promise<SchemaShape> {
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
    `SELECT table_name, column_name, udt_name, is_nullable
     FROM information_schema.columns
     WHERE table_schema = 'public' ORDER BY table_name, ordinal_position`
  )) {
    const type = String(row.udt_name)
    const values = enums[type]
    // Nullability is not compared with the other sides: the oldest tables allow an empty
    // created_at, which the app never writes.
    table(row.table_name).columns[String(row.column_name)] = {
      ...(values
        ? { type: 'text', values }
        : { type: POSTGRES_TYPES[type] ?? type }),
      ...(whole && { nullable: row.is_nullable === 'YES' })
    }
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
            c.confrelid::regclass::text AS target, c.confdeltype
     FROM pg_constraint c
     JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = c.conkey[1]
     WHERE c.contype = 'f' AND c.connamespace = 'public'::regnamespace`
  )) {
    // A reference to an account (`profiles`, or `auth.users` outside the public schema)
    // has no twin on the device.
    const target = String(row.target)
    if (!whole && (target.includes('.') || CLOUD_ONLY.includes(target))) {
      continue
    }
    const action = String(row.confdeltype)
    table(row.table_name).columns[String(row.attname)].references =
      `${row.target} ${ON_DELETE[action] ?? action}`
  }
  if (!whole) for (const name of CLOUD_ONLY) delete shape[name]
  return shape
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
      if (LOCAL_ONLY.includes(String(name))) continue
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
    const db = await openPostgres()
    try {
      ;[postgres, sqlite] = await Promise.all([
        postgresShape(db),
        sqliteShape()
      ])
    } finally {
      await db.close()
    }
  }, POSTGRES_TIMEOUT_MS)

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

// Postgres itself is written twice: docs/schema.sql makes the database of a new install,
// and each docs/migrations file brings an existing one to the same place. A change put in
// only one of them reaches only some of the families. The existing install here is a
// schema.sql of the past (connectors/testing/postgres.ts) with every migration since, so
// what today's schema.sql has and no migration brings is missing from it.
describe('a new install and an upgraded one have the same Postgres tables', () => {
  const INSTALL = 'a new install (docs/schema.sql)'
  const UPGRADE = 'an upgraded install (an old schema.sql + docs/migrations)'
  let install: SchemaShape
  let upgrade: SchemaShape

  async function shapeOf(sources: PostgresSources): Promise<SchemaShape> {
    const db = await openPostgres(sources)
    try {
      return await postgresShape(db, true)
    } finally {
      await db.close()
    }
  }
  const newInstall = (schemaEdit?: string) =>
    shapeOf({ migrations: false, schemaEdit })
  const upgraded = (newMigration?: string) =>
    shapeOf({ oldInstall: true, newMigration })
  const differences = (a: SchemaShape, b: SchemaShape) =>
    schemaDifferences([INSTALL, a], [UPGRADE, b]).sort()

  beforeAll(async () => {
    ;[install, upgrade] = await Promise.all([newInstall(), upgraded()])
  }, POSTGRES_TIMEOUT_MS)

  test('docs/schema.sql and docs/migrations agree', () => {
    expect(differences(install, upgrade)).toEqual([])
  })

  test(
    'the old install really lacks what the migrations bring',
    async () => {
      const old = await shapeOf({ oldInstall: true, migrations: false })
      expect(differences(install, old)).not.toEqual([])
    },
    POSTGRES_TIMEOUT_MS
  )

  test('references to accounts outside the public schema are compared', () => {
    expect(install.profiles.columns.id.references).toBe('auth.users cascade')
  })

  // Both cases edit the sources, never the database built from them.
  test(
    'a change made only in docs/schema.sql is named',
    async () => {
      const edited = await newInstall(
        `ALTER TABLE public.persons ADD COLUMN nickname text;
       CREATE TABLE public.heirlooms (
         id uuid PRIMARY KEY,
         owner uuid REFERENCES public.persons(id) ON DELETE SET NULL
       );
       ALTER TABLE public.gallery_item_persons
         DROP CONSTRAINT gallery_item_persons_pkey, ADD PRIMARY KEY (person_id);
       ALTER TABLE public.gallery_items
         DROP CONSTRAINT gallery_items_hall_id_fkey,
         ADD FOREIGN KEY (hall_id) REFERENCES public.ancestral_halls(id) ON DELETE CASCADE;
       ALTER TABLE public.custom_events ALTER COLUMN name DROP NOT NULL;`
      )
      expect(differences(edited, upgrade)).toEqual([
        `column custom_events.name: nullable is true in ${INSTALL} and false in ${UPGRADE}`,
        `column gallery_items.hall_id: references is "ancestral_halls cascade" in ${INSTALL} and "ancestral_halls set null" in ${UPGRADE}`,
        `column persons.nickname is in ${INSTALL} but not in ${UPGRADE}`,
        `table gallery_item_persons: primary key is ["person_id"] in ${INSTALL} and ["gallery_item_id","person_id"] in ${UPGRADE}`,
        `table heirlooms is in ${INSTALL} but not in ${UPGRADE}`
      ])
    },
    POSTGRES_TIMEOUT_MS
  )

  test(
    'a change made only in docs/migrations is named',
    async () => {
      const migrated = await upgraded(
        `ALTER TABLE public.persons ADD COLUMN nickname text;
       CREATE TABLE public.heirlooms (
         id uuid PRIMARY KEY,
         owner uuid REFERENCES public.persons(id) ON DELETE SET NULL
       );
       ALTER TABLE public.gallery_items DROP CONSTRAINT gallery_items_hall_id_fkey;
       ALTER TABLE public.profiles DROP CONSTRAINT profiles_id_fkey;`
      )
      expect(differences(install, migrated)).toEqual([
        `column gallery_items.hall_id: references is "ancestral_halls set null" in ${INSTALL} and null in ${UPGRADE}`,
        `column persons.nickname is in ${UPGRADE} but not in ${INSTALL}`,
        `column profiles.id: references is "auth.users cascade" in ${INSTALL} and null in ${UPGRADE}`,
        `table heirlooms is in ${UPGRADE} but not in ${INSTALL}`
      ])
    },
    POSTGRES_TIMEOUT_MS
  )
})
