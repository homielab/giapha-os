import type { PGlite } from '@electric-sql/pglite'
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'

import { exportBackup, restoreBackup } from '@/services/backup'
import { mergeMembers } from '@/services/members'
import type { ImportPayload } from '@/utils/backupPayload'

import { toConnectorError as fromPostgres } from '../cloud/errors'
import { ConnectorError } from '../errors'
import { bunSqliteDriver } from '../local/bunSqliteDriver'
import type { SqlDriver } from '../local/driver'
import { createLocalFiles } from '../local/files'
import { createLocalGateway } from '../local/gateway'
import { memoryFileDriver } from '../local/memoryFileDriver'
import { migrate } from '../local/migrate'
import { createLocalProcedures } from '../local/procedures'
import { eq } from '../query'
import {
  INCENSE_DISABLED,
  INCENSE_STILL_BURNING,
  MEMBER_HAS_RELATIONSHIPS
} from '../rules'
import {
  createAccount,
  openPostgres,
  POSTGRES_TIMEOUT_MS,
  queryAs
} from '../testing/postgres'

// The rules the database enforces itself exist twice: triggers on Postgres
// (docs/migrations/20261224180000_enforce_rules_in_database.sql) and on SQLite
// (connectors/local/migrations/0002_enforce_rules.ts). Every case here does the same
// writes on both and compares what each write answered: `ok`, or the code of the rule
// that refused it. On Postgres the checked writes run as a signed-in member through the
// `authenticated` role; what only prepares a case (and moving the clock) runs as the owner.

/** `ok`, the rule that refused the write (`GP001`…), or another error's code. */
type Outcome = string

const id = (n: number) =>
  `00000000-0000-4000-8000-${n.toString(16).padStart(12, '0')}`

interface Side {
  person(n: number): Promise<void>
  link(n: number, a: number, b: number): Promise<void>
  unlink(n: number): Promise<void>
  deletePerson(n: number): Promise<Outcome>
  hall(n: number, incense: boolean): Promise<void>
  setIncense(n: number, incense: boolean): Promise<void>
  /** Offering `n` at a hall by the first or the second user; `litAt`: what the caller claims. */
  offer(
    n: number,
    hall: number,
    by?: 'first' | 'second',
    litAt?: string
  ): Promise<Outcome>
  /** Moves every stored offering into the past. */
  age(minutes: number): Promise<void>
  removeOffering(n: number): Promise<void>
  /** How long ago offering `n` was lit, in whole minutes. */
  minutesSinceLit(n: number): Promise<number>
  close(): Promise<void>
}

const outcomeOf = (error: ConnectorError): Outcome =>
  error.code === 'rule' ? String(error.rule) : error.code

async function postgresSide(): Promise<Side> {
  const db: PGlite = await openPostgres()
  const users = {
    first: await createAccount(db, 'admin'),
    second: await createAccount(db, 'member')
  }
  const asMember = async (
    user: 'first' | 'second',
    sql: string,
    params: unknown[]
  ): Promise<Outcome> => {
    try {
      await queryAs(db, users[user], sql, params)
      return 'ok'
    } catch (error) {
      return outcomeOf(fromPostgres(error))
    }
  }
  return {
    async person(n) {
      await db.query(
        `INSERT INTO public.persons (id, full_name, gender) VALUES ($1, $2, 'male')`,
        [id(n), `Member ${n}`]
      )
    },
    async link(n, a, b) {
      await db.query(
        `INSERT INTO public.relationships (id, type, person_a, person_b) VALUES ($1, 'marriage', $2, $3)`,
        [id(n), id(a), id(b)]
      )
    },
    async unlink(n) {
      await db.query('DELETE FROM public.relationships WHERE id = $1', [id(n)])
    },
    deletePerson: (n) =>
      asMember('first', 'DELETE FROM public.persons WHERE id = $1', [id(n)]),
    async hall(n, incense) {
      await db.query(
        'INSERT INTO public.ancestral_halls (id, name, incense_enabled) VALUES ($1, $2, $3)',
        [id(n), `Hall ${n}`, incense]
      )
    },
    async setIncense(n, incense) {
      await db.query(
        'UPDATE public.ancestral_halls SET incense_enabled = $2 WHERE id = $1',
        [id(n), incense]
      )
    },
    offer: (n, hall, by = 'first', litAt) =>
      asMember(
        by,
        `INSERT INTO public.hall_incense_offerings (id, hall_id, user_id, offered_by, lit_at)
         VALUES ($1, $2, $3, 'Member', COALESCE($4::timestamptz, now()))`,
        [id(n), id(hall), users[by], litAt ?? null]
      ),
    async age(minutes) {
      await db.query(
        `UPDATE public.hall_incense_offerings SET lit_at = lit_at - make_interval(mins => $1)`,
        [minutes]
      )
    },
    async removeOffering(n) {
      await db.query(
        'DELETE FROM public.hall_incense_offerings WHERE id = $1',
        [id(n)]
      )
    },
    async minutesSinceLit(n) {
      const { rows } = await db.query<{ minutes: number }>(
        `SELECT floor(extract(epoch FROM now() - lit_at) / 60)::int AS minutes
         FROM public.hall_incense_offerings WHERE id = $1`,
        [id(n)]
      )
      return rows[0].minutes
    },
    close: () => db.close()
  }
}

const USERS = { first: id(0xf1), second: id(0xf2) }

async function sqliteSide(): Promise<Side> {
  const driver = bunSqliteDriver()
  await migrate(driver)
  const gateway = createLocalGateway(driver)
  const attempt = async (write: () => Promise<unknown>): Promise<Outcome> => {
    try {
      await write()
      return 'ok'
    } catch (error) {
      if (error instanceof ConnectorError) return outcomeOf(error)
      throw error
    }
  }
  return {
    async person(n) {
      await gateway.insert('persons', [
        { id: id(n), full_name: `Member ${n}`, gender: 'male' }
      ])
    },
    async link(n, a, b) {
      await gateway.insert('relationships', [
        { id: id(n), type: 'marriage', person_a: id(a), person_b: id(b) }
      ])
    },
    async unlink(n) {
      await gateway.remove('relationships', [eq('id', id(n))])
    },
    deletePerson: (n) =>
      attempt(() => gateway.remove('persons', [eq('id', id(n))])),
    async hall(n, incense) {
      await gateway.insert('ancestral_halls', [
        { id: id(n), name: `Hall ${n}`, incense_enabled: incense }
      ])
    },
    async setIncense(n, incense) {
      await gateway.update('ancestral_halls', { incense_enabled: incense }, [
        eq('id', id(n))
      ])
    },
    offer: (n, hall, by = 'first', litAt) =>
      attempt(() =>
        gateway.insert('hall_incense_offerings', [
          {
            id: id(n),
            hall_id: id(hall),
            user_id: USERS[by],
            offered_by: 'Member',
            ...(litAt ? { lit_at: litAt } : {})
          }
        ])
      ),
    async age(minutes) {
      await driver.query(
        `UPDATE hall_incense_offerings
         SET lit_at = strftime('%Y-%m-%dT%H:%M:%fZ', lit_at, ?)`,
        [`-${minutes} minutes`]
      )
    },
    async removeOffering(n) {
      await gateway.remove('hall_incense_offerings', [eq('id', id(n))])
    },
    async minutesSinceLit(n) {
      const [row] = await gateway.select('hall_incense_offerings', {
        columns: ['lit_at'],
        where: [eq('id', id(n))]
      })
      return Math.floor((Date.now() - Date.parse(String(row.lit_at))) / 60_000)
    },
    async close() {
      driver.close()
    }
  }
}

describe('database rules: Postgres and SQLite refuse the same writes', () => {
  let sides: { postgres: Side; sqlite: Side }
  beforeAll(async () => {
    sides = { postgres: await postgresSide(), sqlite: await sqliteSide() }
  }, POSTGRES_TIMEOUT_MS)
  afterAll(async () => {
    await sides.postgres.close()
    await sides.sqlite.close()
  })

  /** Runs the case on both databases; the answers must be `expected` on each. */
  async function both<T>(run: (side: Side) => Promise<T>, expected: T) {
    const answers = {
      postgres: await run(sides.postgres),
      sqlite: await run(sides.sqlite)
    }
    expect<unknown>(answers).toEqual({ postgres: expected, sqlite: expected })
  }

  test('a member without relationships is deleted', async () => {
    await both(async (side) => {
      await side.person(1)
      return side.deletePerson(1)
    }, 'ok')
  })

  test('a member with a relationship, on either end, stays until it is removed', async () => {
    await both(
      async (side) => {
        await side.person(2)
        await side.person(3)
        await side.link(4, 2, 3)
        const refused = [await side.deletePerson(2), await side.deletePerson(3)]
        await side.unlink(4)
        return [...refused, await side.deletePerson(2)]
      },
      [MEMBER_HAS_RELATIONSHIPS, MEMBER_HAS_RELATIONSHIPS, 'ok']
    )
  })

  test('incense burns for an hour: one offering per member and hall meanwhile', async () => {
    await both(
      async (side) => {
        await side.hall(10, true)
        await side.hall(11, true)
        const answers = [
          await side.offer(20, 10),
          await side.offer(21, 10),
          // Another hall, and another member, are not held back.
          await side.offer(22, 11),
          await side.offer(23, 10, 'second')
        ]
        await side.age(59)
        answers.push(await side.offer(24, 10))
        await side.age(2)
        answers.push(await side.offer(25, 10), await side.offer(26, 10))
        // Only offerings that still exist count.
        await side.removeOffering(25)
        answers.push(await side.offer(27, 10))
        return answers
      },
      [
        'ok',
        INCENSE_STILL_BURNING,
        'ok',
        'ok',
        INCENSE_STILL_BURNING,
        'ok',
        INCENSE_STILL_BURNING,
        'ok'
      ]
    )
  })

  test('no offering while the hall has incense turned off', async () => {
    await both(
      async (side) => {
        await side.hall(30, false)
        const refused = await side.offer(31, 30)
        await side.setIncense(30, true)
        const lit = await side.offer(32, 30)
        await side.setIncense(30, false)
        // Off wins over still burning.
        return [refused, lit, await side.offer(33, 30)]
      },
      [INCENSE_DISABLED, 'ok', INCENSE_DISABLED]
    )
  })

  test('when the incense was lit is the clock of the database, not what the caller says', async () => {
    await both(
      async (side) => {
        await side.hall(40, true)
        const lit = await side.offer(
          41,
          40,
          'first',
          '2000-01-01T00:00:00.000Z'
        )
        return [lit, await side.minutesSinceLit(41), await side.offer(42, 40)]
      },
      ['ok', 0, INCENSE_STILL_BURNING]
    )
  })
})

describe('database rules on SQLite: the procedures run outside them', () => {
  /** A database with two married members, and the pieces a service needs. */
  async function open() {
    const driver = bunSqliteDriver()
    await migrate(driver)
    const gateway = createLocalGateway(driver)
    await gateway.insert('persons', [
      { id: id(1), full_name: 'An', gender: 'male' },
      { id: id(2), full_name: 'An', gender: 'male' },
      { id: id(3), full_name: 'Binh', gender: 'female' }
    ])
    await gateway.insert('relationships', [
      { id: id(4), type: 'marriage', person_a: id(1), person_b: id(3) },
      { id: id(5), type: 'marriage', person_a: id(2), person_b: id(3) }
    ])
    const connector = (sql: SqlDriver) => ({
      gateway,
      procedures: createLocalProcedures(sql),
      files: createLocalFiles(memoryFileDriver())
    })
    /** The driver whose batches fail at their last statement but one. */
    const failing: SqlDriver = {
      query: driver.query,
      batch: (statements) =>
        driver.batch([
          ...statements.slice(0, -1),
          { sql: 'INSERT INTO no_such_table VALUES (1)' },
          ...statements.slice(-1)
        ])
    }
    const enforced = async () => {
      const [row] = await driver.query(
        'SELECT enforced FROM database_rules',
        []
      )
      const refused = await gateway.remove('persons', [eq('id', id(3))]).then(
        () => 'ok',
        (error: ConnectorError) => error.rule
      )
      return [row.enforced, refused]
    }
    return { driver, gateway, connector, failing, enforced }
  }

  test('a restore over members with relationships passes, and the rules hold again', async () => {
    const db = await open()
    try {
      const file = JSON.parse(
        JSON.stringify(await exportBackup(db.gateway))
      ) as ImportPayload
      const done = await restoreBackup(db.connector(db.driver), file)
      expect(done.imported).toMatchObject({ persons: 3, relationships: 2 })
      expect(await db.enforced()).toEqual([1, MEMBER_HAS_RELATIONSHIPS])
    } finally {
      db.driver.close()
    }
  })

  test('a restore that fails midway leaves the rules on', async () => {
    const db = await open()
    try {
      const file = JSON.parse(
        JSON.stringify(await exportBackup(db.gateway))
      ) as ImportPayload
      await expect(
        restoreBackup(db.connector(db.failing), file)
      ).rejects.toThrow()
      expect(await db.gateway.count('persons', [])).toBe(3)
      expect(await db.enforced()).toEqual([1, MEMBER_HAS_RELATIONSHIPS])
    } finally {
      db.driver.close()
    }
  })

  test('a merge of members with relationships passes, and the rules hold again', async () => {
    const db = await open()
    try {
      await mergeMembers(db.connector(db.driver), id(1), id(2))
      expect(await db.gateway.count('persons', [])).toBe(2)
      expect(await db.enforced()).toEqual([1, MEMBER_HAS_RELATIONSHIPS])
    } finally {
      db.driver.close()
    }
  })

  test('a merge that fails midway leaves the rules on', async () => {
    const db = await open()
    try {
      await expect(
        mergeMembers(db.connector(db.failing), id(1), id(2))
      ).rejects.toThrow()
      expect(await db.gateway.count('persons', [])).toBe(3)
      expect(await db.enforced()).toEqual([1, MEMBER_HAS_RELATIONSHIPS])
    } finally {
      db.driver.close()
    }
  })

  test('with the switch off, as inside a procedure, a member goes with their relationships', async () => {
    const db = await open()
    try {
      await db.driver.batch([
        { sql: 'UPDATE database_rules SET enforced = 0 WHERE id = 1' },
        { sql: 'DELETE FROM persons WHERE id = ?', params: [id(1)] },
        { sql: 'UPDATE database_rules SET enforced = 1 WHERE id = 1' }
      ])
      expect(await db.gateway.count('relationships', [])).toBe(1)
      expect(await db.enforced()).toEqual([1, MEMBER_HAS_RELATIONSHIPS])
    } finally {
      db.driver.close()
    }
  })
})

describe('deleting a hall on Postgres', () => {
  test(
    'only an administrator deletes it; its offerings and prayers go, its photos stay unmarked',
    async () => {
      const db: PGlite = await openPostgres()
      try {
        const admin = await createAccount(db, 'admin')
        const member = await createAccount(db, 'member')
        await db.query(
          `INSERT INTO public.ancestral_halls (id, name) VALUES ($1, 'Hall 1'), ($2, 'Hall 2')`,
          [id(1), id(2)]
        )
        await db.query(
          `INSERT INTO public.hall_incense_offerings (id, hall_id, user_id, offered_by)
         VALUES ($1, $2, $5, 'Member'), ($3, $4, $5, 'Member')`,
          [id(11), id(1), id(12), id(2), member]
        )
        await db.query(
          `INSERT INTO public.hall_incense_prayers (offering_id, user_id, prayer)
         VALUES ($1, $3, 'one'), ($2, $3, 'two')`,
          [id(11), id(12), member]
        )
        await db.query(
          `INSERT INTO public.gallery_items (id, title, image_url, hall_id) VALUES ($1, 'Gate', 'gate.jpg', $2)`,
          [id(21), id(1)]
        )
        const remove = (userId: string) =>
          queryAs<{ id: string }>(
            db,
            userId,
            'DELETE FROM public.ancestral_halls WHERE id = $1 RETURNING id',
            [id(1)]
          )
        const left = async (table: string, column: string) =>
          (
            await db.query<Record<string, unknown>>(
              `SELECT ${column} AS value FROM public.${table} ORDER BY 1`
            )
          ).rows.map((row) => row.value)

        // Turned down without an error: no row is the member's to delete.
        expect(await remove(member)).toEqual([])
        expect(await left('ancestral_halls', 'id')).toEqual([id(1), id(2)])
        expect(await left('hall_incense_prayers', 'prayer')).toEqual([
          'one',
          'two'
        ])

        expect(await remove(admin)).toEqual([{ id: id(1) }])
        expect(await left('ancestral_halls', 'id')).toEqual([id(2)])
        expect(await left('hall_incense_offerings', 'hall_id')).toEqual([id(2)])
        expect(await left('hall_incense_prayers', 'prayer')).toEqual(['two'])
        expect(await left('gallery_items', 'hall_id')).toEqual([null])
      } finally {
        await db.close()
      }
    },
    POSTGRES_TIMEOUT_MS
  )
})

describe('the merit book on Postgres', () => {
  test(
    'members read the entries and never who gave an anonymous one; only an administrator writes',
    async () => {
      const db: PGlite = await openPostgres()
      try {
        const admin = await createAccount(db, 'admin')
        const member = await createAccount(db, 'member')
        await db.query(
          `INSERT INTO public.ancestral_halls (id, name) VALUES ($1, 'Hall 1')`,
          [id(1)]
        )
        const outcome = async (
          userId: string,
          sql: string,
          params: unknown[]
        ): Promise<Outcome | number> => {
          try {
            return (await queryAs(db, userId, sql, params)).length
          } catch (error) {
            return outcomeOf(fromPostgres(error))
          }
        }
        const add = (userId: string, n: number, anonymous: boolean) =>
          outcome(
            userId,
            `INSERT INTO public.hall_merit_entries
             (id, hall_id, contributor_name, anonymous, amount, contributed_on)
           VALUES ($1, $2, $3, $4, 500000, '2026-02-17') RETURNING id`,
            [id(n), id(1), anonymous ? '' : 'Named', anonymous]
          )
        const hide = (userId: string, n: number) =>
          outcome(
            userId,
            `INSERT INTO public.hall_merit_private (entry_id, contributor_name)
           VALUES ($1, 'Hidden') RETURNING entry_id`,
            [id(n)]
          )

        expect(await add(admin, 11, false)).toBe(1)
        expect(await add(admin, 12, true)).toBe(1)
        expect(await hide(admin, 12)).toBe(1)

        // The member reads the book, without the name kept apart.
        const read = await queryAs<{ contributor_name: string }>(
          db,
          member,
          'SELECT contributor_name FROM public.hall_merit_entries ORDER BY id',
          []
        )
        expect(read.map((row) => row.contributor_name)).toEqual(['Named', ''])
        const select = 'SELECT entry_id FROM public.hall_merit_private'
        expect(await outcome(member, select, [])).toBe(0)
        expect(await outcome(admin, select, [])).toBe(1)

        // No write is the member's: an insert is refused, the others find no row.
        expect(await add(member, 13, false)).not.toBe(1)
        expect(await hide(member, 11)).not.toBe(1)
        expect(
          await outcome(
            member,
            `UPDATE public.hall_merit_entries SET amount = 1 RETURNING id`,
            []
          )
        ).toBe(0)
        expect(
          await outcome(
            member,
            'DELETE FROM public.hall_merit_entries RETURNING id',
            []
          )
        ).toBe(0)
        expect(
          await outcome(
            member,
            'DELETE FROM public.hall_merit_private RETURNING entry_id',
            []
          )
        ).toBe(0)
        const stored = await db.query<{ amount: string | number }>(
          'SELECT amount FROM public.hall_merit_entries ORDER BY id'
        )
        expect(stored.rows.map((row) => Number(row.amount))).toEqual([
          500000, 500000
        ])

        // An anonymous entry cannot carry a name, whoever writes it.
        expect(
          await outcome(
            admin,
            `UPDATE public.hall_merit_entries SET contributor_name = 'Leaked'
           WHERE id = $1 RETURNING id`,
            [id(12)]
          )
        ).not.toBe(1)

        expect(
          await outcome(
            admin,
            `UPDATE public.hall_merit_entries SET amount = 2 WHERE id = $1 RETURNING id`,
            [id(11)]
          )
        ).toBe(1)
        // Deleting the entry takes the name kept apart with it; the hall takes its book.
        expect(
          await outcome(
            admin,
            'DELETE FROM public.hall_merit_entries WHERE id = $1 RETURNING id',
            [id(12)]
          )
        ).toBe(1)
        expect(await outcome(admin, select, [])).toBe(0)
        await queryAs(db, admin, 'DELETE FROM public.ancestral_halls', [])
        expect(
          (await db.query('SELECT id FROM public.hall_merit_entries')).rows
        ).toEqual([])
      } finally {
        await db.close()
      }
    },
    POSTGRES_TIMEOUT_MS
  )
})
