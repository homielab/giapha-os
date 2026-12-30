import type { PGlite } from '@electric-sql/pglite'
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  test
} from 'bun:test'

import { LOCAL_USER_ID, SCHEMA, type Table, type TableName } from '@/core'

import { toConnectorError } from '../cloud/errors'
import { ConnectorError, type ConnectorErrorCode } from '../errors'
import { bunSqliteDriver } from '../local/bunSqliteDriver'
import type { SqlDriver } from '../local/driver'
import { createLocalGateway } from '../local/gateway'
import { migrate } from '../local/migrate'
import { createLocalProcedures } from '../local/procedures'
import {
  createAccount,
  openPostgres,
  POSTGRES_TIMEOUT_MS,
  queryAs
} from '../testing/postgres'
import type {
  Gateway,
  Procedures,
  RestoreExtras,
  RestoreResult
} from '../types'

// The four procedures exist twice: plpgsql functions on Postgres (docs/migrations) and
// TypeScript on SQLite (connectors/local/procedures.ts). Every scenario here stores the same
// rows in both databases, runs the same call on both, and compares what it answered and
// every row left in the tables. The Postgres functions run as a signed-in admin through the
// `authenticated` role, as the web version calls them.
//
// Rows come from core/schema.ts (`fixture`): a value in every column, so a new column is
// part of every scenario the day it is added to the schema.

const TABLES = [
  'persons',
  'relationships',
  'person_details_private',
  'custom_events',
  'gallery_items',
  'gallery_item_persons',
  'ancestral_halls',
  'family_settings',
  'hall_merit_entries',
  'hall_merit_private'
] as const satisfies readonly TableName[]
type Name = (typeof TABLES)[number]
type Json = Record<string, unknown>
type Seed = Partial<Record<Name, Json[]>>
type Dump = Record<Name, Json[]>

/** The id of row `n` of a table: the same in every run, valid as a UUID. */
const idOf = (table: string, n: number) =>
  `${(TABLES.indexOf(table as Name) + 1).toString(16).padStart(8, '0')}-0000-4000-8000-${n.toString(16).padStart(12, '0')}`

/** Row `n` of a table with a value in every column, chosen by the column's type. */
function fixture(tableName: Name, n: number, overrides: Json = {}): Json {
  const table: Table = SCHEMA[tableName]
  const row: Json = {}
  for (const [name, column] of Object.entries(table.columns)) {
    if (column.references) row[name] = idOf(column.references.table, n)
    else if (table.primaryKey.includes(name) && column.type === 'uuid') {
      row[name] = idOf(tableName, n)
    } else if (column.type === 'uuid') row[name] = null
    else if (column.type === 'integer') row[name] = n + 1
    else if (column.type === 'boolean') row[name] = n % 2 === 0
    else if (column.type === 'timestamp') {
      row[name] = `2024-01-0${(n % 9) + 1}T0${name.length % 10}:00:00.000Z`
    } else if (column.type === 'date') row[name] = `2023-05-1${n % 10}`
    else if (column.type === 'json') {
      row[name] = column.default?.kind === 'json' ? column.default.value : []
    } else if (column.values)
      row[name] = column.values[n % column.values.length]
    else row[name] = `${name} ${n}`
  }
  return { ...row, ...overrides }
}

const person = (n: number, overrides: Json = {}) =>
  fixture('persons', n, overrides)
const link = (n: number, a: number, b: number, type: string, more: Json = {}) =>
  fixture('relationships', n, {
    person_a: idOf('persons', a),
    person_b: idOf('persons', b),
    type,
    // Only a marriage can be divorced, and only a divorce has a year.
    divorced: type === 'marriage',
    divorce_year: type === 'marriage' ? 2000 + n : null,
    ...more
  })
const details = (n: number, overrides: Json = {}) =>
  fixture('person_details_private', n, overrides)
const event = (n: number, overrides: Json = {}) =>
  fixture('custom_events', n, overrides)
const photo = (n: number) => fixture('gallery_items', n, { hall_id: null })
const tag = (photoN: number, personN: number) => ({
  gallery_item_id: idOf('gallery_items', photoN),
  person_id: idOf('persons', personN)
})

/** A family both databases start with: three members, their rows, two photos. */
const family = (): Seed => ({
  persons: [person(1), person(2), person(3)],
  relationships: [link(1, 1, 2, 'marriage'), link(2, 1, 3, 'biological_child')],
  person_details_private: [details(1)],
  custom_events: [event(1)],
  gallery_items: [photo(1), photo(2)],
  gallery_item_persons: [tag(1, 1), tag(2, 3)]
})

/** The payload the app builds for restore_backup and append_import. */
function payloadOf(rows: Seed, more: Json = {}) {
  const sections = {
    persons: rows.persons ?? [],
    relationships: rows.relationships ?? [],
    person_details_private: rows.person_details_private ?? [],
    custom_events: rows.custom_events ?? []
  }
  return {
    version: 1,
    counts: {
      persons: sections.persons.length,
      relationships: sections.relationships.length,
      person_details_private: sections.person_details_private.length,
      custom_events: sections.custom_events.length
    },
    ...sections,
    ...more
  }
}

let pg: PGlite
let admin: string
let member: string
let driver: SqlDriver & { close(): void }
let local: Gateway

/** The Postgres functions behind the same interface, called as `userId`. */
function postgresProcedures(userId: string): Procedures {
  async function call<T>(sql: string, params: unknown[]): Promise<T> {
    try {
      const [row] = await queryAs<{ result: T }>(pg, userId, sql, params)
      return row.result
    } catch (error) {
      throw toConnectorError(error)
    }
  }
  return {
    updateGenerations: (updates) =>
      call('SELECT public.update_generations($1::jsonb) AS result', [
        JSON.stringify(updates)
      ]),
    restoreBackup: async (payload) => ({
      counts: await call('SELECT public.restore_backup($1::jsonb) AS result', [
        JSON.stringify(payload)
      ]),
      extrasRestored: false
    }),
    appendImport: (payload) =>
      call('SELECT public.append_import($1::jsonb) AS result', [
        JSON.stringify(payload)
      ]),
    mergePersons: (keepId, dropId) =>
      call('SELECT public.merge_persons($1::uuid, $2::uuid) AS result', [
        keepId,
        dropId
      ])
  }
}

async function store(seed: Seed) {
  for (const name of TABLES) {
    const rows = seed[name] ?? []
    if (rows.length === 0) continue
    await (local as unknown as LooseGateway).insert(name, rows)
    const table: Table = SCHEMA[name]
    for (const row of rows) {
      const columns = Object.keys(row)
      await pg.query(
        `INSERT INTO public.${name} (${columns.join(', ')}) VALUES (${columns
          .map((column, i) =>
            table.columns[column].type === 'json'
              ? `$${i + 1}::jsonb`
              : `$${i + 1}`
          )
          .join(', ')})`,
        columns.map((column) =>
          table.columns[column].type === 'json'
            ? JSON.stringify(row[column])
            : row[column]
        )
      )
    }
  }
}

interface LooseGateway {
  insert(table: string, rows: Json[]): Promise<unknown>
  select(table: string): Promise<Json[]>
}

/**
 * A row as both databases agree on it. Times written by the call itself are `now` on both
 * (they differ by milliseconds); the user who wrote is the admin on Postgres and the one
 * local user on SQLite; ids the database makes up are left out; Postgres lists other names
 * in no promised order.
 */
function normalize(name: Name, row: Json, startedAt: number): Json {
  const table: Table = SCHEMA[name]
  const out: Json = {}
  for (const [column, def] of Object.entries(table.columns)) {
    let value = row[column] ?? null
    if (def.type === 'timestamp' && typeof value === 'string') {
      const time = Date.parse(value)
      value = time >= startedAt - 1000 ? 'now' : new Date(time).toISOString()
    }
    if (value === admin) value = LOCAL_USER_ID
    if (column === 'other_names' && typeof value === 'string') {
      value = value.split(', ').sort()
    }
    out[column] = value
  }
  if (name === 'relationships') delete out.id
  return out
}

const sorted = (rows: Json[]) =>
  rows
    .map((row) => JSON.stringify(row))
    .sort()
    .map((row) => JSON.parse(row) as Json)

async function dump(
  read: (name: Name) => Promise<Json[]>,
  startedAt: number
): Promise<Dump> {
  const tables = {} as Dump
  for (const name of TABLES) {
    tables[name] = sorted(
      (await read(name)).map((row) => normalize(name, row, startedAt))
    )
  }
  return tables
}

const readPostgres = async (name: Name) =>
  (
    await pg.query<{ row: Json }>(
      `SELECT to_jsonb(t) AS row FROM public.${name} t`
    )
  ).rows.map((r) => r.row)
const readLocal = (name: Name) =>
  (local as unknown as LooseGateway).select(name)

interface Outcome {
  /** What the call answered, or the code it was refused with. */
  result?: unknown
  refused?: ConnectorErrorCode
  tables: Dump
}

async function outcome(
  call: () => Promise<unknown>,
  read: (name: Name) => Promise<Json[]>
): Promise<Outcome> {
  const startedAt = Date.now()
  try {
    const result = await call()
    return { result, tables: await dump(read, startedAt) }
  } catch (error) {
    if (!(error instanceof ConnectorError)) throw error
    return { refused: error.code, tables: await dump(read, startedAt) }
  }
}

/**
 * Stores `seed` in both databases, runs `call` on both, and expects the same answer and the
 * same rows. Resolves to the outcome (of SQLite) for what a scenario checks on top.
 */
async function onBoth(
  seed: Seed,
  call: (procedures: Procedures) => Promise<unknown>
): Promise<Outcome & { before: Dump }> {
  await store(seed)
  const before = await dump(readLocal, Date.now())
  const postgres = await outcome(
    () => call(postgresProcedures(admin)),
    readPostgres
  )
  const sqlite = await outcome(
    () => call(createLocalProcedures(driver)),
    readLocal
  )
  // extrasRestored differs by design: only SQLite writes halls and settings itself.
  const answer = (o: Outcome) =>
    o.result && typeof o.result === 'object' && 'counts' in o.result
      ? o.result.counts
      : o.result
  expect({ ...sqlite, result: answer(sqlite) }).toEqual({
    ...postgres,
    result: answer(postgres)
  })
  return { ...sqlite, before }
}

/** The same, for a call both must refuse without changing a row. */
async function refusedOnBoth(
  seed: Seed,
  call: (procedures: Procedures) => Promise<unknown>
) {
  const done = await onBoth(seed, call)
  expect(done.result).toBeUndefined()
  expect(done.tables).toEqual(done.before)
  return done.refused
}

/** What a signed-in member who is not an admin gets from the Postgres function. */
async function asMember(
  seed: Seed,
  call: (procedures: Procedures) => Promise<unknown>
) {
  await store(seed)
  const before = await dump(readPostgres, Date.now())
  const done = await outcome(
    () => call(postgresProcedures(member)),
    readPostgres
  )
  expect(done.tables).toEqual(before)
  return done.refused
}

/**
 * The local procedures on a driver whose batch gets one more statement before its last
 * one, a statement that fails: everything written before it must be undone.
 */
function failingMidway(): Procedures {
  return createLocalProcedures({
    query: (sql, params) => driver.query(sql, params),
    batch: (statements) =>
      driver.batch([
        ...statements.slice(0, -1),
        { sql: 'INSERT INTO persons (id) VALUES (NULL)' },
        ...statements.slice(-1)
      ])
  })
}

async function unchangedWhenFailingMidway(
  seed: Seed,
  call: (procedures: Procedures) => Promise<unknown>
) {
  await (local as unknown as LooseGateway).select('persons')
  for (const name of TABLES) {
    const rows = seed[name] ?? []
    if (rows.length > 0)
      await (local as unknown as LooseGateway).insert(name, rows)
  }
  const before = await dump(readLocal, Date.now())
  const done = await outcome(() => call(failingMidway()), readLocal)
  expect(done.refused).toBe('not_null')
  expect(done.tables).toEqual(before)
}

beforeAll(async () => {
  pg = await openPostgres()
  admin = await createAccount(pg, 'admin')
  member = await createAccount(pg, 'member')
}, POSTGRES_TIMEOUT_MS)

afterAll(async () => {
  await pg.close()
})

beforeEach(async () => {
  driver?.close()
  driver = bunSqliteDriver()
  await migrate(driver)
  local = createLocalGateway(driver)
  await pg.exec(
    `TRUNCATE public.persons, public.custom_events, public.gallery_items, public.ancestral_halls CASCADE`
  )
}, POSTGRES_TIMEOUT_MS)

afterAll(() => driver?.close())

/** Columns a backup does not carry: the database fills them in on a restore. */
const NOT_RESTORED: Partial<Record<Name, string[]>> = {
  persons: ['created_at', 'updated_at'],
  relationships: ['id', 'updated_at'],
  person_details_private: ['created_at', 'updated_at'],
  custom_events: ['created_by', 'created_at', 'updated_at']
}

describe('restoreBackup', () => {
  const backup = (): Seed => ({
    persons: [person(11), person(12), person(3, { full_name: 'Replaced' })],
    relationships: [
      link(11, 11, 12, 'marriage'),
      link(12, 11, 3, 'adopted_child')
    ],
    person_details_private: [details(11), details(3)],
    custom_events: [event(11), event(12)]
  })

  test('replaces the tree by the backup, every column of it', async () => {
    const rows = backup()
    const done = await onBoth(family(), (p) => p.restoreBackup(payloadOf(rows)))
    expect((done.result as RestoreResult).counts).toEqual({
      persons: 3,
      relationships: 2,
      person_details_private: 2,
      custom_events: 2
    })
    // A column added to the schema is in the fixture: this fails until the restore (on
    // both databases) writes it, or it is listed as filled in by the database.
    for (const name of Object.keys(NOT_RESTORED) as Name[]) {
      const skip = NOT_RESTORED[name]!
      const strip = (row: Json) =>
        Object.fromEntries(
          Object.entries(row).filter(([column]) => !skip.includes(column))
        )
      expect(done.tables[name].map(strip)).toEqual(
        sorted(rows[name]!.map((row) => strip(normalize(name, row, Infinity))))
      )
    }
  })

  test('a backup without photo tags keeps those of the members it restores', async () => {
    const done = await onBoth(family(), (p) =>
      p.restoreBackup(payloadOf(backup()))
    )
    // Member 1 is not in the backup, member 3 is.
    expect(done.tables.gallery_item_persons).toEqual([tag(2, 3)])
  })

  test('a photo tag added just before the local restore writes is kept', async () => {
    await store(family())
    const procedures = createLocalProcedures({
      query: (sql, params) => driver.query(sql, params),
      batch: async (statements) => {
        await (local as unknown as LooseGateway).insert(
          'gallery_item_persons',
          [tag(1, 3)]
        )
        await driver.batch(statements)
      }
    })
    await procedures.restoreBackup(payloadOf(backup()))
    expect(sorted(await readLocal('gallery_item_persons'))).toEqual(
      sorted([tag(1, 3), tag(2, 3)])
    )
    // Nothing of the step is left behind.
    expect(
      await driver.query(
        "SELECT name FROM sqlite_temp_master WHERE name = 'restore_kept_tags'",
        []
      )
    ).toEqual([])
  })

  test('a backup with photo tags sets them, skipping missing photos and members', async () => {
    const tags = [tag(1, 11), tag(1, 11), tag(2, 12), tag(9, 11), tag(1, 99)]
    const done = await onBoth(family(), (p) =>
      p.restoreBackup(payloadOf(backup(), { gallery_item_persons: tags }))
    )
    expect(done.tables.gallery_item_persons).toEqual(
      sorted([tag(1, 11), tag(2, 12)])
    )
  })

  test('fills in what an old backup lacks', async () => {
    const old = {
      persons: [{ id: idOf('persons', 20), full_name: 'Old', gender: 'male' }],
      relationships: [],
      custom_events: [
        {
          id: idOf('custom_events', 20),
          name: 'Day',
          event_date: '2020-02-02',
          recurrence: ''
        }
      ]
    }
    const done = await onBoth(family(), (p) => p.restoreBackup(payloadOf(old)))
    expect(done.tables.persons[0]).toMatchObject({
      is_deceased: false,
      is_in_law: false,
      burial_place: null
    })
    expect(done.tables.custom_events[0]).toMatchObject({ recurrence: 'none' })
  })

  test.each<[string, (rows: ReturnType<typeof payloadOf>) => unknown]>([
    ['not an object', () => []],
    ['another version', (p) => ({ ...p, version: 2 })],
    ['no counts', (p) => ({ ...p, counts: undefined })],
    ['a section that is not a list', (p) => ({ ...p, relationships: {} })],
    [
      'counts that do not match',
      (p) => ({ ...p, counts: { ...p.counts, persons: 2 } })
    ],
    [
      'a count that is not a number',
      (p) => ({ ...p, counts: { ...p.counts, persons: '3' } })
    ],
    [
      'no members',
      (p) => ({ ...p, persons: [], counts: { ...p.counts, persons: 0 } })
    ],
    ['tags that are not a list', (p) => ({ ...p, gallery_item_persons: {} })]
  ])('refuses %s', async (_name, change) => {
    const payload = change(payloadOf(backup())) as never
    expect(await refusedOnBoth(family(), (p) => p.restoreBackup(payload))).toBe(
      'invalid_value'
    )
  })

  test('refuses more rows than the limits', async () => {
    const many = (count: number) => Array.from({ length: count }, () => ({}))
    for (const [section, count] of [
      ['persons', 10_001],
      ['relationships', 30_001],
      ['person_details_private', 10_001],
      ['custom_events', 10_001]
    ] as const) {
      const payload = payloadOf({ ...backup(), [section]: many(count) })
      expect(await refusedOnBoth({}, (p) => p.restoreBackup(payload))).toBe(
        'invalid_value'
      )
    }
    const tags = payloadOf(backup(), { gallery_item_persons: many(100_001) })
    expect(await refusedOnBoth({}, (p) => p.restoreBackup(tags))).toBe(
      'invalid_value'
    )
  })

  test.each<[string, (rows: Seed) => void, ConnectorErrorCode]>([
    [
      'a relationship to a member that is not in it',
      (rows) => rows.relationships!.push(link(13, 11, 99, 'marriage')),
      'foreign_key'
    ],
    [
      'the same member twice',
      (rows) => rows.persons!.push(person(11)),
      'unique'
    ],
    [
      'a value that fits no column',
      (rows) => rows.custom_events!.push(event(13, { event_date: 'soon' })),
      'invalid_value'
    ],
    [
      'a member without a name',
      (rows) => rows.persons!.push(person(14, { full_name: null })),
      'not_null'
    ]
  ])('a backup with %s changes nothing', async (_name, spoil, code) => {
    const rows = backup()
    spoil(rows)
    expect(
      await refusedOnBoth(family(), (p) => p.restoreBackup(payloadOf(rows)))
    ).toBe(code)
  })

  test('only an admin restores', async () => {
    expect(
      await asMember(family(), (p) => p.restoreBackup(payloadOf(backup())))
    ).toBe('permission')
  })

  test('a statement failing midway leaves the local database unchanged', async () => {
    await unchangedWhenFailingMidway(family(), (p) =>
      p.restoreBackup(payloadOf(backup()))
    )
  })

  test('SQLite restores halls and settings in the same transaction', async () => {
    const seed: Seed = {
      ...family(),
      ancestral_halls: [
        fixture('ancestral_halls', 1),
        fixture('ancestral_halls', 2)
      ]
    }
    for (const name of TABLES) {
      if (seed[name])
        await (local as unknown as LooseGateway).insert(name, seed[name])
    }
    const extras: RestoreExtras = {
      halls: [
        fixture('ancestral_halls', 2, { name: 'Renamed' }),
        fixture('ancestral_halls', 3)
      ] as unknown as RestoreExtras['halls'],
      settings: { introduction: 'Our family', kinship_terms: { uncle: 'Bác' } }
    }
    const before = await dump(readLocal, Date.now())

    // A backup that fails takes its halls and settings down with it.
    const spoiled = backup()
    spoiled.relationships!.push(link(13, 11, 99, 'marriage'))
    const procedures = createLocalProcedures(driver)
    const failed = await outcome(
      () => procedures.restoreBackup(payloadOf(spoiled), extras),
      readLocal
    )
    expect(failed.refused).toBe('foreign_key')
    expect(failed.tables).toEqual(before)

    const done = await procedures.restoreBackup(payloadOf(backup()), extras)
    expect(done.extrasRestored).toBe(true)
    const halls = await readLocal('ancestral_halls')
    expect(halls.map((hall) => hall.name).sort()).toEqual(['Renamed', 'name 3'])
    expect(await readLocal('family_settings')).toEqual([
      { id: 1, introduction: 'Our family', kinship_terms: { uncle: 'Bác' } }
    ])
  })
})

describe('appendImport', () => {
  const file = (): Seed => ({
    persons: [person(21), person(22)],
    relationships: [link(21, 21, 22, 'biological_child')],
    person_details_private: [details(21)],
    custom_events: [event(21)]
  })

  test('adds the rows and leaves what is stored alone', async () => {
    const done = await onBoth(family(), (p) =>
      p.appendImport(payloadOf(file()))
    )
    expect(done.result).toEqual({
      persons: 2,
      relationships: 1,
      person_details_private: 1,
      custom_events: 1
    })
    expect(done.tables.persons).toHaveLength(5)
    expect(done.tables.gallery_item_persons).toEqual(
      done.before.gallery_item_persons
    )
  })

  test.each<[string, (rows: ReturnType<typeof payloadOf>) => unknown]>([
    ['not an object', () => 'file'],
    ['another version', (p) => ({ ...p, version: 0 })],
    ['no counts', (p) => ({ ...p, counts: null })],
    [
      'a section that is not a list',
      (p) => ({ ...p, custom_events: undefined })
    ],
    [
      'counts that do not match',
      (p) => ({ ...p, counts: { ...p.counts, relationships: 0 } })
    ],
    [
      'no members',
      (p) => ({ ...p, persons: [], counts: { ...p.counts, persons: 0 } })
    ]
  ])('refuses %s', async (_name, change) => {
    const payload = change(payloadOf(file())) as never
    expect(await refusedOnBoth(family(), (p) => p.appendImport(payload))).toBe(
      'invalid_value'
    )
  })

  test('refuses more rows than the limits', async () => {
    const payload = payloadOf({
      ...file(),
      persons: Array.from({ length: 10_001 }, () => ({}))
    })
    expect(await refusedOnBoth({}, (p) => p.appendImport(payload))).toBe(
      'invalid_value'
    )
  })

  test.each<[string, (rows: Seed) => void, ConnectorErrorCode]>([
    [
      'an id that is stored already',
      (rows) => rows.custom_events!.push(event(1)),
      'unique'
    ],
    [
      'a relationship to nobody',
      (rows) => rows.relationships!.push(link(22, 21, 99, 'marriage')),
      'foreign_key'
    ],
    [
      'a relationship of a kind that does not exist',
      (rows) => rows.relationships!.push(link(22, 22, 21, 'friend')),
      'invalid_value'
    ]
  ])('a file with %s adds nothing', async (_name, spoil, code) => {
    const rows = file()
    spoil(rows)
    expect(
      await refusedOnBoth(family(), (p) => p.appendImport(payloadOf(rows)))
    ).toBe(code)
  })

  test('only an admin imports', async () => {
    expect(
      await asMember(family(), (p) => p.appendImport(payloadOf(file())))
    ).toBe('permission')
  })

  test('a statement failing midway leaves the local database unchanged', async () => {
    await unchangedWhenFailingMidway(family(), (p) =>
      p.appendImport(payloadOf(file()))
    )
  })
})

describe('updateGenerations', () => {
  const ids = [1, 2, 3].map((n) => idOf('persons', n))

  test('changes only the columns whose key is present', async () => {
    const done = await onBoth(family(), (p) =>
      p.updateGenerations([
        { id: ids[0], generation: 7 },
        { id: ids[1], birth_order: null, is_in_law: true },
        { id: ids[2] }
      ])
    )
    expect(done.result).toBe(3)
    const byId = Object.fromEntries(
      done.tables.persons.map((row) => [row.id, row])
    )
    expect(byId[ids[0]]).toMatchObject({ generation: 7, birth_order: 2 })
    expect(byId[ids[1]]).toMatchObject({
      generation: 3,
      birth_order: null,
      is_in_law: true
    })
    expect(byId[ids[2]]).toMatchObject({ generation: 4, updated_at: 'now' })
  })

  test('nothing to update is not a call to the database', async () => {
    const done = await onBoth(family(), (p) => p.updateGenerations([]))
    expect(done.result).toBe(0)
    expect(done.tables).toEqual(done.before)
  })

  test.each<[string, unknown, ConnectorErrorCode]>([
    ['not a list', { id: ids[0] }, 'invalid_value'],
    ['a row without an id', [{ generation: 1 }], 'invalid_value'],
    ['a row that is not an object', [ids[0]], 'invalid_value'],
    [
      'a member listed twice',
      [
        { id: ids[0], generation: 1 },
        { id: ids[0], generation: 2 }
      ],
      'invalid_value'
    ],
    [
      'an id that is not a UUID',
      [{ id: 'first', generation: 1 }],
      'invalid_value'
    ],
    [
      'a member that is gone, after a valid one',
      [
        { id: ids[0], generation: 9 },
        { id: idOf('persons', 99), generation: 9 }
      ],
      'conflict'
    ],
    [
      'a value the column refuses, after a valid one',
      [
        { id: ids[0], generation: 9 },
        { id: ids[1], is_in_law: null }
      ],
      'not_null'
    ]
  ])('refuses %s and changes nothing', async (_name, updates, code) => {
    expect(
      await refusedOnBoth(family(), (p) =>
        p.updateGenerations(updates as never)
      )
    ).toBe(code)
  })

  test('a member who may not edit changes nothing', async () => {
    expect(
      await asMember(family(), (p) =>
        p.updateGenerations([{ id: ids[0], generation: 9 }])
      )
    ).toBe('conflict')
  })

  test('a statement failing midway leaves the local database unchanged', async () => {
    await unchangedWhenFailingMidway(family(), (p) =>
      p.updateGenerations(ids.map((id) => ({ id, generation: 9 })))
    )
  })
})

describe('mergePersons', () => {
  const KEEP = idOf('persons', 1)
  const DROP = idOf('persons', 2)
  const empty = Object.fromEntries(
    Object.entries(SCHEMA.persons.columns)
      .filter(([, column]) => column.nullable)
      .map(([name]) => [name, null])
  )

  /** Members 1 (kept) and 2 (merged) with relatives 3 to 6 and every kind of link. */
  const tangled = (keep: Json = {}, drop: Json = {}): Seed => ({
    persons: [
      person(1, keep),
      person(2, drop),
      person(3),
      person(4),
      person(5),
      person(6)
    ],
    relationships: [
      // Between the two: goes away.
      link(1, 1, 2, 'marriage'),
      link(2, 2, 1, 'adopted_child'),
      // The kept member has it already: removed, also a marriage written the other way.
      link(3, 3, 1, 'biological_child'),
      link(4, 3, 2, 'biological_child'),
      link(5, 1, 4, 'marriage'),
      link(6, 4, 2, 'marriage'),
      // Only the merged member has it: moved, on either side.
      link(7, 2, 5, 'biological_child'),
      link(8, 6, 2, 'marriage'),
      // Same people, another kind: moved.
      link(9, 3, 2, 'adopted_child'),
      // Nothing to do with either.
      link(10, 5, 6, 'marriage')
    ],
    gallery_items: [photo(1), photo(2), photo(3)],
    gallery_item_persons: [tag(1, 2), tag(2, 1), tag(2, 2), tag(3, 3)]
  })

  test('moves relationships and photo tags, drops the doubles', async () => {
    const done = await onBoth(tangled(), (p) => p.mergePersons(KEEP, DROP))
    expect(done.result).toMatchObject({
      relationships_moved: 3,
      relationships_dropped: 4
    })
    expect(done.tables.persons.map((row) => row.id)).not.toContain(DROP)
    expect(done.tables.relationships).toHaveLength(6)
    expect(done.tables.gallery_item_persons).toEqual(
      sorted([tag(1, 1), tag(2, 1), tag(3, 3)])
    )
  })

  test('a divorce recorded only on the removed marriage stays', async () => {
    const running = { divorced: false, divorce_year: null }
    const ended = (year: number | null) => ({
      divorced: true,
      divorce_year: year
    })
    const done = await onBoth(
      {
        persons: [1, 2, 3, 4, 5, 6].map((n) => person(n)),
        relationships: [
          link(1, 1, 3, 'marriage', running),
          link(2, 3, 2, 'marriage', ended(1990)),
          // A year known only on the removed one.
          link(3, 4, 1, 'marriage', ended(null)),
          link(4, 4, 2, 'marriage', ended(1995)),
          // The kept member's own year wins.
          link(5, 1, 5, 'marriage', ended(2001)),
          link(6, 2, 5, 'marriage', ended(2002)),
          // A marriage that goes on does not undo a divorce, and is moved as it is.
          link(7, 2, 6, 'marriage', running)
        ]
      },
      (p) => p.mergePersons(KEEP, DROP)
    )
    const divorceWith = (n: number) => {
      const other = idOf('persons', n)
      const rows = done.tables.relationships.filter(
        (row) => row.person_a === other || row.person_b === other
      )
      return rows.map((row) => [row.divorced, row.divorce_year])
    }
    expect(divorceWith(3)).toEqual([[true, 1990]])
    expect(divorceWith(4)).toEqual([[true, 1995]])
    expect(divorceWith(5)).toEqual([[true, 2001]])
    expect(divorceWith(6)).toEqual([[false, null]])
  })

  test('halls that name the merged member name the kept one, once', async () => {
    const worshipped = (n: number | null, name: string) => ({
      personId: n === null ? null : idOf('persons', n),
      name,
      title: `title of ${name}`
    })
    const hall = (n: number, overrides: Json) =>
      fixture('ancestral_halls', n, overrides)
    const done = await onBoth(
      {
        ...tangled(),
        ancestral_halls: [
          // Head, caretaker and listed twice: after the kept member, and alone.
          hall(1, {
            head_person_id: DROP,
            keeper_person_id: DROP,
            worshipped: [
              worshipped(3, 'three'),
              worshipped(1, 'kept'),
              worshipped(null, 'no profile'),
              worshipped(2, 'merged'),
              worshipped(null, 'another without')
            ]
          }),
          // Only the merged member is listed, twice; the kept one is the caretaker.
          hall(2, {
            head_person_id: idOf('persons', 3),
            keeper_person_id: KEEP,
            worshipped: [worshipped(2, 'merged'), worshipped(2, 'again')]
          }),
          // Only the head.
          hall(3, {
            head_person_id: DROP,
            worshipped: [worshipped(4, 'four')]
          }),
          // Names neither: untouched, the kept member listed twice included.
          hall(4, {
            head_person_id: KEEP,
            worshipped: [worshipped(1, 'kept'), worshipped(1, 'kept again')]
          })
        ]
      },
      (p) => p.mergePersons(KEEP, DROP)
    )
    const halls = done.tables.ancestral_halls
    expect(JSON.stringify(halls)).not.toContain(DROP)
    const listed = (n: number) =>
      (
        halls.find((row) => row.id === idOf('ancestral_halls', n))!
          .worshipped as Json[]
      ).map((entry) => [entry.personId, entry.name])
    expect(listed(1)).toEqual([
      [idOf('persons', 3), 'three'],
      [KEEP, 'kept'],
      [null, 'no profile'],
      [null, 'another without']
    ])
    expect(listed(2)).toEqual([[KEEP, 'merged']])
    expect(listed(4)).toHaveLength(2)
    expect(
      halls.map((row) => [row.head_person_id, row.keeper_person_id])
    ).toEqual([
      [KEEP, KEEP],
      [idOf('persons', 3), KEEP],
      [KEEP, null],
      [KEEP, null]
    ])
  })

  test('the merit book names the kept member, also where an anonymous name is kept', async () => {
    const entry = (n: number, overrides: Json) =>
      fixture('hall_merit_entries', n, {
        hall_id: idOf('ancestral_halls', 1),
        anonymous: false,
        ...overrides
      })
    const done = await onBoth(
      {
        persons: [person(1), person(2), person(3)],
        ancestral_halls: [fixture('ancestral_halls', 1)],
        hall_merit_entries: [
          entry(1, { person_id: DROP }),
          entry(2, { person_id: idOf('persons', 3) }),
          entry(3, { anonymous: true, contributor_name: '' }),
          entry(4, { person_id: KEEP })
        ],
        hall_merit_private: [
          fixture('hall_merit_private', 3, { person_id: DROP })
        ]
      },
      (p) => p.mergePersons(KEEP, DROP)
    )
    expect(done.tables.hall_merit_entries.map((row) => row.person_id)).toEqual([
      KEEP,
      idOf('persons', 3),
      null,
      KEEP
    ])
    expect(done.tables.hall_merit_private.map((row) => row.person_id)).toEqual([
      KEEP
    ])
  })

  test("empty fields of the kept member take the merged member's values", async () => {
    const done = await onBoth(
      {
        ...tangled(
          { ...empty, is_deceased: false, is_in_law: false, burial_place: '' },
          { is_deceased: true, is_in_law: true }
        ),
        person_details_private: [details(2)]
      },
      (p) => p.mergePersons(KEEP, DROP)
    )
    const drop = person(2)
    const kept = done.tables.persons.find((row) => row.id === KEEP)!
    // Every column of a member is either merged or named here as never taken over.
    const own = [
      'id',
      'full_name',
      'gender',
      'created_at',
      'updated_at',
      'other_names'
    ]
    for (const name of Object.keys(SCHEMA.persons.columns)) {
      if (!own.includes(name))
        expect([name, kept[name]]).toEqual([name, drop[name]])
    }
    expect(kept.other_names).toEqual(['full_name 2', 'other_names 2'])
    expect(kept.updated_at).toBe('now')
    expect(done.result).toMatchObject({
      person_fields_filled: 17,
      details_fields_filled: 0
    })
    // The merged member's private details become the kept member's.
    expect(done.tables.person_details_private).toMatchObject([
      { person_id: KEEP, phone_number: 'phone_number 2' }
    ])
  })

  test('values of the kept member win; names and notes are joined', async () => {
    const done = await onBoth(
      {
        ...tangled(
          { full_name: 'Tran An', other_names: 'An', note: 'kept' },
          {
            full_name: 'TRAN AN',
            other_names: ' Ti ,An,, tran an ',
            note: 'merged'
          }
        ),
        person_details_private: [
          details(1, { occupation: '', current_residence: null }),
          details(2, { current_residence: '' })
        ]
      },
      (p) => p.mergePersons(KEEP, DROP)
    )
    const kept = done.tables.persons.find((row) => row.id === KEEP)!
    expect(kept).toMatchObject({
      ...normalize('persons', person(1), Infinity),
      full_name: 'Tran An',
      other_names: ['An', 'Ti'],
      note: 'kept\nmerged',
      // A flag set on either member stays set.
      is_deceased: true,
      is_in_law: true,
      updated_at: 'now'
    })
    expect(done.result).toMatchObject({
      // The two flags, and the two names the kept member did not have.
      person_fields_filled: 4,
      details_fields_filled: 1
    })
    expect(done.tables.person_details_private).toMatchObject([
      {
        person_id: KEEP,
        phone_number: 'phone_number 1',
        occupation: 'occupation 2',
        current_residence: ''
      }
    ])
  })

  test('nothing to take over changes only what is removed', async () => {
    const same = { other_names: 'One', note: 'same' }
    const done = await onBoth(
      {
        persons: [person(1, same), person(2, { ...person(1, same), id: DROP })]
      },
      (p) => p.mergePersons(KEEP, DROP)
    )
    expect(done.result).toEqual({
      relationships_moved: 0,
      relationships_dropped: 0,
      details_fields_filled: 0,
      person_fields_filled: 1
    })
    expect(done.tables.persons).toMatchObject([
      { id: KEEP, note: 'same\nsame' }
    ])
  })

  test.each<[string, string, string, ConnectorErrorCode]>([
    ['the same member twice', KEEP, KEEP, 'invalid_value'],
    ['an id that is not a UUID', KEEP, 'second', 'invalid_value'],
    ['a kept member that is gone', idOf('persons', 99), DROP, 'conflict'],
    ['a merged member that is gone', KEEP, idOf('persons', 99), 'conflict']
  ])('refuses %s and changes nothing', async (_name, keep, drop, code) => {
    expect(
      await refusedOnBoth(tangled(), (p) => p.mergePersons(keep, drop))
    ).toBe(code)
  })

  test('only an admin merges', async () => {
    expect(await asMember(tangled(), (p) => p.mergePersons(KEEP, DROP))).toBe(
      'permission'
    )
  })

  test('a statement failing midway leaves the local database unchanged', async () => {
    await unchangedWhenFailingMidway(
      { ...tangled(), person_details_private: [details(1), details(2)] },
      (p) => p.mergePersons(KEEP, DROP)
    )
  })

  describe('a row that changed after it was read stops the local merge', () => {
    const update = (sql: string, id: string) => () =>
      driver.batch([{ sql, params: [id], changes: 1 }])
    const phone = (id: string) =>
      update(
        "UPDATE person_details_private SET phone_number = '0900 000 000' WHERE person_id = ?",
        id
      )
    const insert = (name: Name, row: Json) => async () => {
      await (local as unknown as LooseGateway).insert(name, [row])
    }

    // What someone writes between the read and the write, on which stored details.
    const cases: [string, Json[], () => Promise<void>][] = [
      [
        'a relationship of the merged member is added',
        [],
        insert('relationships', link(11, 2, 3, 'marriage'))
      ],
      [
        'the kept member is edited',
        [],
        update("UPDATE persons SET note = 'late' WHERE id = ?", KEEP)
      ],
      [
        'the merged member is edited',
        [],
        update("UPDATE persons SET note = 'late' WHERE id = ?", DROP)
      ],
      [
        'the merged member gets its first details',
        [],
        insert('person_details_private', details(2))
      ],
      [
        'the merged member gets its first details, the kept one has some',
        [details(1)],
        insert('person_details_private', details(2))
      ],
      [
        'the details of the merged member are edited, the kept one has some',
        [details(1), details(2)],
        phone(DROP)
      ],
      [
        'the details of the merged member are edited, the kept one has none',
        [details(2)],
        phone(DROP)
      ],
      [
        'the details of the kept member are edited',
        [details(1), details(2)],
        phone(KEEP)
      ],
      [
        'the kept member gets its first details',
        [details(2)],
        insert('person_details_private', details(1))
      ],
      [
        'a hall naming the merged member is edited',
        [],
        update(
          'UPDATE ancestral_halls SET keeper_person_id = head_person_id WHERE head_person_id = ?',
          DROP
        )
      ]
    ]

    test.each(cases)('%s', async (_what, stored, lateWrite) => {
      const seed: Seed = {
        ...tangled(),
        person_details_private: stored,
        ancestral_halls: [
          fixture('ancestral_halls', 1, { head_person_id: DROP })
        ]
      }
      for (const name of TABLES) {
        const rows = seed[name] ?? []
        if (rows.length > 0)
          await (local as unknown as LooseGateway).insert(name, rows)
      }
      let after: Dump | undefined
      const procedures = createLocalProcedures({
        query: (sql, params) => driver.query(sql, params),
        batch: async (statements) => {
          await lateWrite()
          after = await dump(readLocal, Date.now())
          await driver.batch(statements)
        }
      })
      const done = await outcome(
        () => procedures.mergePersons(KEEP, DROP),
        readLocal
      )
      expect(done.refused).toBe('conflict')
      // The late write stays, the merge wrote nothing.
      expect(after).toBeDefined()
      expect(done.tables).toEqual(after!)
    })
  })
})
