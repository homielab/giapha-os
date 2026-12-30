import { afterAll, beforeAll, describe, expect, test } from 'bun:test'

import type { ColumnName, NewRow } from '@/core'
import { personsRepository, relationshipsRepository } from '@/repositories'

import { ConnectorError, type ConnectorErrorCode } from '../errors'
import {
  all,
  eq,
  escapeLike,
  gte,
  isIn,
  isNull,
  like,
  neq,
  notIn,
  notNull,
  or
} from '../query'
import type { Filter, Gateway } from '../types'

// What every gateway must do, written once. A data source is ready when these pass on it:
// local.test.ts runs them on SQLite with every `bun test`, connectors/cloud/contract.test.ts on a Supabase
// project before a release.
//
// The scenarios own only the rows they create (members named with the run's prefix) and
// delete them at the end, so they also pass on a database that already holds a family.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

async function failure(promise: Promise<unknown>): Promise<ConnectorErrorCode> {
  try {
    await promise
  } catch (err) {
    expect(err).toBeInstanceOf(ConnectorError)
    return (err as ConnectorError).code
  }
  throw new Error('expected the gateway to reject')
}

export function describeGatewayContract(
  name: string,
  open: () => Promise<{ gateway: Gateway; close?: () => Promise<void> | void }>
) {
  describe(`gateway contract: ${name}`, () => {
    const prefix = `contract-${crypto.randomUUID().slice(0, 8)}-`
    const mine = like('full_name', `${escapeLike(prefix)}%`)
    let gateway: Gateway
    let close: (() => Promise<void> | void) | undefined
    // The fixed family of the read scenarios, by short name.
    const ids: Record<string, string> = {}

    const person = (
      short: string,
      extra: Partial<NewRow<'persons'>> = {}
    ): NewRow<'persons'> => ({
      full_name: prefix + short,
      gender: 'male',
      ...extra
    })
    const names = (rows: { full_name: string }[]) =>
      rows.map((row) => row.full_name.slice(prefix.length))

    beforeAll(async () => {
      ;({ gateway, close } = await open())
      const rows = await gateway.insert(
        'persons',
        [
          person('An', { birth_year: 1950, generation: 1, is_deceased: true }),
          person('Binh', { birth_year: 1975, generation: 2 }),
          person('Chi', { birth_year: 1980, generation: 2, gender: 'female' }),
          person('Dung', { generation: 3, note: 'no birth year' }),
          person('100%_sure', { birth_year: 2000, note: 'a*b' }),
          person('100 percent', { birth_year: 2001 })
        ],
        { returning: ['id', 'full_name'] }
      )
      for (const row of rows) ids[row.full_name.slice(prefix.length)] = row.id
      await gateway.insert('relationships', [
        { type: 'marriage', person_a: ids.Binh, person_b: ids.Chi },
        { type: 'biological_child', person_a: ids.An, person_b: ids.Binh },
        { type: 'biological_child', person_a: ids.Binh, person_b: ids.Dung }
      ])
    })

    afterAll(async () => {
      if (gateway) {
        // A member with relationships stays (a rule of the database): those go first.
        const members = (
          await gateway.select('persons', { columns: ['id'], where: [mine] })
        ).map((row) => row.id)
        await gateway.remove('relationships', [
          or(isIn('person_a', members), isIn('person_b', members))
        ])
        await gateway.remove('persons', [mine])
      }
      await close?.()
    })

    describe('select', () => {
      test('returns exactly the columns asked for, in their own types', async () => {
        const [an] = await gateway.select('persons', {
          columns: ['id', 'full_name', 'birth_year', 'is_deceased', 'note'],
          where: [eq('id', ids.An)]
        })
        expect(an).toEqual({
          id: ids.An,
          full_name: `${prefix}An`,
          birth_year: 1950,
          is_deceased: true,
          note: null
        })
      })

      test('returns whole rows without a column list', async () => {
        const [binh] = await gateway.select('persons', {
          where: [eq('id', ids.Binh)]
        })
        expect(binh).toMatchObject({
          id: ids.Binh,
          gender: 'male',
          is_deceased: false,
          is_in_law: false,
          birth_order: null,
          generation: 2
        })
        expect(Number.isNaN(Date.parse(binh.created_at))).toBe(false)
        expect(Number.isNaN(Date.parse(binh.updated_at))).toBe(false)
      })

      test('orders with empty values where asked, and by id last', async () => {
        const by = async (descending: boolean, nulls: 'first' | 'last') =>
          names(
            await gateway.select('persons', {
              columns: ['full_name'],
              where: [mine, notNull('generation')],
              orderBy: [{ column: 'birth_year', descending, nulls }]
            })
          )
        expect(await by(false, 'last')).toEqual(['An', 'Binh', 'Chi', 'Dung'])
        expect(await by(false, 'first')).toEqual(['Dung', 'An', 'Binh', 'Chi'])
        expect(await by(true, 'last')).toEqual(['Chi', 'Binh', 'An', 'Dung'])
        expect(await by(true, 'first')).toEqual(['Dung', 'Chi', 'Binh', 'An'])

        const sameYear = await gateway.select('persons', {
          columns: ['id'],
          where: [mine, eq('generation', 2)],
          orderBy: [{ column: 'generation' }]
        })
        expect(sameYear.map((row) => row.id)).toEqual(
          [ids.Binh, ids.Chi].sort()
        )
      })

      test('puts empty values last ascending and first descending by default', async () => {
        const by = async (descending: boolean) =>
          names(
            await gateway.select('persons', {
              columns: ['full_name'],
              where: [mine, notNull('generation')],
              orderBy: [{ column: 'birth_year', descending }]
            })
          )
        expect(await by(false)).toEqual(['An', 'Binh', 'Chi', 'Dung'])
        expect(await by(true)).toEqual(['Dung', 'Chi', 'Binh', 'An'])
      })

      test('limit and offset cut the ordered result', async () => {
        const query = {
          columns: ['full_name'] as const,
          where: [mine, notNull('generation')],
          orderBy: [{ column: 'birth_year' as const, nulls: 'last' as const }]
        }
        expect(
          names(await gateway.select('persons', { ...query, limit: 2 }))
        ).toEqual(['An', 'Binh'])
        expect(
          names(
            await gateway.select('persons', { ...query, limit: 2, offset: 1 })
          )
        ).toEqual(['Binh', 'Chi'])
        expect(
          names(await gateway.select('persons', { ...query, offset: 3 }))
        ).toEqual(['Dung'])
        expect(await gateway.select('persons', { ...query, limit: 0 })).toEqual(
          []
        )
      })
    })

    describe('filters', () => {
      const found = async (...where: Filter<ColumnName<'persons'>>[]) =>
        names(
          await gateway.select('persons', {
            columns: ['full_name'],
            where: [mine, notNull('generation'), ...where],
            orderBy: [{ column: 'birth_year', nulls: 'last' }]
          })
        )

      test('eq and neq; neq leaves empty values out', async () => {
        expect(await found(eq('gender', 'female'))).toEqual(['Chi'])
        expect(await found(eq('is_deceased', true))).toEqual(['An'])
        expect(await found(neq('birth_year', 1950))).toEqual(['Binh', 'Chi'])
      })

      test('in and notIn; an empty list matches nothing, or everything', async () => {
        expect(await found(isIn('id', [ids.An, ids.Chi]))).toEqual([
          'An',
          'Chi'
        ])
        expect(await found(notIn('birth_year', [1950, 1975]))).toEqual(['Chi'])
        expect(await found(isIn('id', []))).toEqual([])
        expect(await found(notIn('id', []))).toHaveLength(4)
      })

      test('isNull, notNull and gte', async () => {
        expect(await found(isNull('birth_year'))).toEqual(['Dung'])
        expect(await found(notNull('note'))).toEqual(['Dung'])
        expect(await found(gte('birth_year', 1975))).toEqual(['Binh', 'Chi'])
      })

      test('or holds when one of its conditions holds', async () => {
        expect(
          await found(or(eq('birth_year', 1950), isNull('birth_year')))
        ).toEqual(['An', 'Dung'])
        expect(
          await found(
            or(
              isIn('id', [ids.Chi]),
              like('full_name', `${escapeLike(prefix)}B%`),
              eq('note', 'a "quoted", (odd) value')
            )
          )
        ).toEqual(['Binh', 'Chi'])
        expect(await found(or(isIn('id', []), eq('id', ids.An)))).toEqual([
          'An'
        ])
        expect(await found(or(isIn('id', [])))).toEqual([])
      })

      test('a branch of or can need several conditions at once', async () => {
        expect(
          await found(
            or(
              all(gte('birth_year', 1975), like('full_name', '%B%')),
              all(isNull('birth_year'), notNull('note'))
            )
          )
        ).toEqual(['Binh', 'Dung'])
        // A branch that can match nothing is dropped, one without conditions matches all.
        expect(
          await found(or(all(isIn('id', []), notNull('id')), eq('id', ids.An)))
        ).toEqual(['An'])
        expect(
          await found(or(all(notIn('id', [])), eq('id', ids.An)))
        ).toHaveLength(4)
        expect(await found(or(all(eq('id', ids.An), notNull('id'))))).toEqual([
          'An'
        ])
      })

      test('like matches case-sensitively and escapes its wildcards', async () => {
        const liked = async (pattern: string) =>
          names(
            await gateway.select('persons', {
              columns: ['full_name'],
              where: [like('full_name', escapeLike(prefix) + pattern)],
              orderBy: [{ column: 'birth_year', nulls: 'last' }]
            })
          )
        expect(await liked('100%')).toEqual(['100%_sure', '100 percent'])
        expect(await liked('100_sure')).toEqual([])
        expect(await liked(`${escapeLike('100%_')}%`)).toEqual(['100%_sure'])
        expect(await liked('_n')).toEqual(['An'])
        expect(await liked('an')).toEqual([])
        // A star is plain text (Supabase may match any one character in its place).
        expect(
          names(
            await gateway.select('persons', {
              columns: ['full_name'],
              where: [mine, like('note', 'a*b')]
            })
          )
        ).toEqual(['100%_sure'])
      })

      test('rejects a value that does not fit its column', async () => {
        expect(
          await failure(
            gateway.select('persons', { where: [eq('id', 'not-a-uuid')] })
          )
        ).toBe('invalid_value')
      })

      test('rejects a column the table does not have', async () => {
        expect(
          await failure(
            gateway.select('persons', {
              where: [eq('nickname' as 'note', 'x')]
            })
          )
        ).toBe('missing_column')
        expect(
          await failure(
            gateway.select('persons', { columns: ['nickname' as 'note'] })
          )
        ).toBe('missing_column')
      })
    })

    test('count counts the matching rows', async () => {
      expect(await gateway.count('persons', [mine])).toBe(6)
      expect(await gateway.count('persons', [mine, gte('generation', 2)])).toBe(
        3
      )
      expect(await gateway.count('persons', [isIn('id', [])])).toBe(0)
      expect(
        await gateway.count('relationships', [
          or(eq('person_a', ids.Binh), eq('person_b', ids.Binh))
        ])
      ).toBe(3)
    })

    describe('writes', () => {
      test('insert fills defaults and returns the primary key, or the columns asked for', async () => {
        const [byDefault] = await gateway.insert('persons', [person('w-new')])
        expect(Object.keys(byDefault)).toEqual(['id'])
        expect(byDefault.id).toMatch(UUID)

        const before = Date.now()
        const [row] = await gateway.insert(
          'persons',
          [person('w-full', { gender: 'other' })],
          { returning: ['id', 'gender', 'is_in_law', 'note', 'created_at'] }
        )
        expect(row).toMatchObject({ gender: 'other', is_in_law: false })
        expect(row.note).toBeNull()
        // The database's clock, give or take a minute.
        expect(Math.abs(Date.parse(row.created_at) - before)).toBeLessThan(
          60_000
        )
        expect(await gateway.insert('persons', [])).toEqual([])
      })

      test('rows of one insert may give different columns', async () => {
        const rows = await gateway.insert(
          'persons',
          [
            person('w-mixed-1', { is_deceased: true }),
            person('w-mixed-2', { birth_year: 1999 })
          ],
          { returning: ['full_name', 'is_deceased', 'birth_year'] }
        )
        expect(
          rows.sort((a, b) => a.full_name.localeCompare(b.full_name))
        ).toEqual([
          {
            full_name: `${prefix}w-mixed-1`,
            is_deceased: true,
            birth_year: null
          },
          {
            full_name: `${prefix}w-mixed-2`,
            is_deceased: false,
            birth_year: 1999
          }
        ])
      })

      test('a timestamp keeps its instant whatever its spelling', async () => {
        const [row] = await gateway.insert(
          'persons',
          [person('w-time', { created_at: '2020-01-02T03:04:05.678+07:00' })],
          { returning: ['id', 'created_at'] }
        )
        expect(Date.parse(row.created_at)).toBe(
          Date.parse('2020-01-01T20:04:05.678Z')
        )
        expect(
          await gateway.count('persons', [
            eq('id', row.id),
            gte('created_at', '2020-01-02T03:04:05.678+07:00')
          ])
        ).toBe(1)
        expect(
          await gateway.count('persons', [
            eq('id', row.id),
            gte('created_at', '2020-01-01T20:04:05.679Z')
          ])
        ).toBe(0)
      })

      test('update changes the matching rows, returns them and moves updated_at', async () => {
        const [made] = await gateway.insert('persons', [person('w-update')], {
          returning: ['id', 'updated_at']
        })
        const [changed] = await gateway.update(
          'persons',
          { note: 'changed', is_deceased: true, updated_at: '2001-01-01' },
          [eq('id', made.id)],
          { returning: ['id', 'note', 'is_deceased', 'updated_at'] }
        )
        expect(changed).toMatchObject({
          id: made.id,
          note: 'changed',
          is_deceased: true
        })
        expect(Date.parse(changed.updated_at)).toBeGreaterThanOrEqual(
          Date.parse(made.updated_at)
        )
      })

      test('a conditional update changes nothing when its condition fails', async () => {
        const [made] = await gateway.insert('persons', [
          person('w-conditional', { avatar_url: 'a.jpg' })
        ])
        const where = (url: string) => [
          eq('id', made.id),
          eq('avatar_url', url)
        ]
        expect(
          await gateway.update(
            'persons',
            { avatar_url: 'c.jpg' },
            where('b.jpg')
          )
        ).toEqual([])
        expect(
          await gateway.update(
            'persons',
            { avatar_url: 'c.jpg' },
            where('a.jpg')
          )
        ).toEqual([{ id: made.id }])
        expect(
          await gateway.update('persons', { note: 'x' }, [isIn('id', [])])
        ).toEqual([])
      })

      test('update and remove refuse to run without a filter', async () => {
        expect(
          await failure(gateway.update('persons', { note: 'x' }, []))
        ).toBe('invalid_query')
        expect(await failure(gateway.remove('persons', []))).toBe(
          'invalid_query'
        )
      })

      // Relationships would go along too, but the database keeps a member who still
      // has some (rules.test.ts): the private details stand for what goes with a member.
      test('remove returns the deleted rows and takes what belongs to them along', async () => {
        const [a] = await gateway.insert('persons', [person('w-remove-a')])
        await gateway.insert('person_details_private', [{ person_id: a.id }])
        expect(
          await gateway.remove('persons', [eq('id', a.id)], {
            returning: ['id', 'full_name']
          })
        ).toEqual([{ id: a.id, full_name: `${prefix}w-remove-a` }])
        expect(
          await gateway.count('person_details_private', [eq('person_id', a.id)])
        ).toBe(0)
        expect(await gateway.remove('persons', [eq('id', a.id)])).toEqual([])
      })

      test('upsert inserts, then updates the given columns of the row it finds', async () => {
        const [a, b] = await gateway.insert('persons', [
          person('w-upsert-a'),
          person('w-upsert-b')
        ])
        const link = {
          type: 'marriage',
          person_a: a.id,
          person_b: b.id
        } as const
        const options = {
          onConflict: ['person_a', 'person_b', 'type'],
          returning: ['id', 'note', 'created_at']
        } as const
        const [first] = await gateway.upsert(
          'relationships',
          [{ ...link, note: 'first' }],
          options
        )
        const [second] = await gateway.upsert(
          'relationships',
          [{ ...link, note: 'second' }],
          options
        )
        expect(first.note).toBe('first')
        expect(second).toEqual({ ...first, note: 'second' })
        expect(
          await gateway.count('relationships', [eq('person_a', a.id)])
        ).toBe(1)
      })
    })

    describe('errors', () => {
      const link = (a: string, b: string) =>
        gateway.insert('relationships', [
          { type: 'marriage', person_a: a, person_b: b }
        ])

      test('unique', async () => {
        expect(await failure(link(ids.Binh, ids.Chi))).toBe('unique')
      })
      test('foreign_key', async () => {
        expect(await failure(link(ids.An, crypto.randomUUID()))).toBe(
          'foreign_key'
        )
      })
      test('check', async () => {
        expect(await failure(link(ids.An, ids.An))).toBe('check')
      })
      test('check: only a marriage can be divorced, only a divorce has a year', async () => {
        const refused = [
          { type: 'biological_child', divorced: true },
          { type: 'adopted_child', divorced: true, divorce_year: 1990 },
          { type: 'marriage', divorce_year: 1990 },
          { type: 'marriage', divorced: true, divorce_year: 0 }
        ] as const
        for (const row of refused) {
          expect(
            await failure(
              gateway.insert('relationships', [
                { ...row, person_a: ids.An, person_b: ids.Chi }
              ])
            )
          ).toBe('check')
        }
      })
      test('not_null', async () => {
        expect(
          await failure(
            gateway.insert('persons', [{ gender: 'male' } as NewRow<'persons'>])
          )
        ).toBe('not_null')
      })
      test('invalid_value', async () => {
        expect(
          await failure(
            gateway.insert('persons', [
              person('e-gender', { gender: 'unknown' as 'other' })
            ])
          )
        ).toBe('invalid_value')
        expect(
          await failure(
            gateway.insert('persons', [
              person('e-time', { created_at: 'not a date' })
            ])
          )
        ).toBe('invalid_value')
      })
    })

    test('a read without a limit returns every row, past the 1,000 of one page', async () => {
      const total = 1_050
      await gateway.insert(
        'persons',
        Array.from({ length: total }, (_, i) =>
          person(`page-${i}`, {
            birth_year: i % 7 === 0 ? null : 1900 + (i % 50)
          })
        )
      )
      const pages = like('full_name', `${escapeLike(`${prefix}page-`)}%`)
      const rows = await gateway.select('persons', {
        columns: ['id', 'birth_year'],
        where: [pages],
        orderBy: [{ column: 'birth_year', nulls: 'last' }]
      })
      expect(rows).toHaveLength(total)
      expect(new Set(rows.map((row) => row.id)).size).toBe(total)
      const expected = [...rows].sort(
        (a, b) =>
          (a.birth_year ?? Infinity) - (b.birth_year ?? Infinity) ||
          (a.id < b.id ? -1 : 1)
      )
      expect(rows).toEqual(expected)
      expect(await gateway.count('persons', [pages])).toBe(total)

      const limited = await gateway.select('persons', {
        columns: ['id'],
        where: [pages],
        limit: 1_020,
        offset: 10
      })
      expect(limited).toHaveLength(1_020)
      expect(await gateway.remove('persons', [pages])).toHaveLength(total)
    })

    // The repositories of the tables above, here because only a test in connectors/ may
    // build a real gateway to run them on.
    describe('repositories', () => {
      test('persons: eldest first with unknown birth years last, typed columns', async () => {
        const rows = await personsRepository(gateway).listByBirthYear([
          'id',
          'full_name'
        ])
        const family = new Set(
          ['An', 'Binh', 'Chi', 'Dung'].map((short) => prefix + short)
        )
        const own = rows.filter((row) => family.has(row.full_name))
        expect(Object.keys(rows[0]).sort()).toEqual(['full_name', 'id'])
        expect(names(own)).toEqual(['An', 'Binh', 'Chi', 'Dung'])

        const all = await personsRepository(gateway).list(['id'])
        expect(all.map((row) => row.id)).toEqual(
          all.map((row) => row.id).sort()
        )
      })

      test('relationships: all, one type, and oldest first', async () => {
        const repository = relationshipsRepository(gateway)
        const family = new Set([ids.An, ids.Binh, ids.Chi, ids.Dung])
        const own = <T extends { person_a: string }>(rows: T[]) =>
          rows.filter((row) => family.has(row.person_a))

        expect(own(await repository.list(['person_a', 'type']))).toHaveLength(3)
        expect(
          own(
            await repository.list(['person_a', 'person_b'], {
              type: 'marriage'
            })
          )
        ).toEqual([{ person_a: ids.Binh, person_b: ids.Chi }])

        const whole = own(await repository.listByCreation())
        expect(whole).toHaveLength(3)
        const times = whole.map((row) => Date.parse(row.created_at))
        expect(times).toEqual([...times].sort((a, b) => a - b))
      })
    })
  })
}
