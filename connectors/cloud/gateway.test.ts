import { describe, expect, test } from 'bun:test'

import {
  fakeSupabase,
  type FakeCall,
  type FakeResult
} from '@/connectors/cloud/testing/fakeSupabase'

import { ConnectorError } from '../errors'
import {
  all,
  eq,
  gte,
  isIn,
  isNull,
  like,
  neq,
  notIn,
  notNull,
  or
} from '../query'
import { createCloudGateway } from './gateway'

const A = '11111111-1111-4111-8111-111111111111'

function setup(respond: (call: FakeCall) => FakeResult = () => ({ data: [] })) {
  const { client, calls } = fakeSupabase(respond)
  return { gateway: createCloudGateway(client), calls }
}

async function codeOf(promise: Promise<unknown>) {
  const err = await promise.then(
    () => null,
    (e: unknown) => e
  )
  expect(err).toBeInstanceOf(ConnectorError)
  return (err as ConnectorError).code
}

describe('cloud gateway', () => {
  test('select sends the column list, or * for whole rows', async () => {
    const { gateway, calls } = setup()
    await gateway.select('persons', { columns: ['id', 'full_name'] })
    await gateway.select('persons')
    expect(calls.map((c) => c.columns)).toEqual(['id, full_name', '*'])
  })

  test('translates each filter', async () => {
    const { gateway, calls } = setup()
    await gateway.select('persons', {
      where: [
        eq('gender', 'male'),
        neq('birth_year', 1950),
        gte('generation', 2),
        like('avatar_url', '%a\\_b*c%'),
        isIn('id', [A]),
        notIn('note', ['a,b', 'c"d', 1]),
        isNull('death_year'),
        notNull('birth_year'),
        or(
          eq('note', 'x, y (z)'),
          like('full_name', 'a\\%b*'),
          isIn('birth_year', [1, 2]),
          notIn('gender', ['male']),
          isNull('note'),
          notNull('note'),
          eq('is_deceased', true),
          all(notNull('birth_month'), notNull('birth_day'))
        )
      ]
    })
    expect(calls[0].filters).toEqual([
      ['eq', 'gender', 'male'],
      ['neq', 'birth_year', 1950],
      ['gte', 'generation', 2],
      ['like', 'avatar_url', '%a\\_b_c%'],
      ['in', 'id', [A]],
      ['not', 'note', ['in', '("a,b","c\\"d",1)']],
      ['is', 'death_year', null],
      ['not', 'birth_year', ['is', null]],
      [
        'or',
        '',
        'note.eq."x, y (z)",full_name.like."a\\\\%b_",birth_year.in.(1,2),gender.not.in.("male"),note.is.null,note.not.is.null,is_deceased.eq.true,and(birth_month.not.is.null,birth_day.not.is.null)'
      ]
    ])
  })

  test('a read without a limit pages until every row is read', async () => {
    const rows = Array.from({ length: 2_300 }, (_, i) => ({ id: String(i) }))
    const { gateway, calls } = setup(() => ({ data: rows }))
    expect(await gateway.select('persons', { columns: ['id'] })).toHaveLength(
      2_300
    )
    expect(calls[0].range).toEqual([0, 999])
    expect(calls.length).toBeGreaterThan(1)
  })

  test('a read with a limit is one request for that range', async () => {
    const rows = Array.from({ length: 50 }, (_, i) => ({ id: String(i) }))
    const { gateway, calls } = setup(() => ({ data: rows }))
    const page = await gateway.select('persons', { limit: 10, offset: 20 })
    expect(page.map((row) => row.id)).toEqual(
      rows.slice(20, 30).map((r) => r.id)
    )
    expect(calls.map((c) => c.range)).toEqual([[20, 29]])
  })

  test('a filter no row can match is answered without a request', async () => {
    const { gateway, calls } = setup()
    expect(
      await gateway.select('persons', { where: [isIn('id', [])] })
    ).toEqual([])
    expect(await gateway.count('persons', [isIn('id', [])])).toBe(0)
    expect(
      await gateway.update('persons', { note: 'x' }, [isIn('id', [])])
    ).toEqual([])
    expect(await gateway.remove('persons', [isIn('id', [])])).toEqual([])
    expect(calls).toEqual([])
  })

  test('count asks for the count only', async () => {
    const { gateway, calls } = setup(() => ({ count: 7 }))
    expect(await gateway.count('persons', [eq('gender', 'male')])).toBe(7)
    expect(calls[0].selectOptions).toEqual({ count: 'exact', head: true })
  })

  test('writes return the primary key unless told otherwise', async () => {
    const { gateway, calls } = setup(() => ({ data: [{ id: A }] }))
    await gateway.insert('persons', [{ full_name: 'An', gender: 'male' }])
    await gateway.update('persons', { note: 'x' }, [eq('id', A)], {
      returning: ['id', 'note']
    })
    await gateway.remove('persons', [eq('id', A)])
    await gateway.upsert(
      'relationships',
      [{ type: 'marriage', person_a: A, person_b: A }],
      { onConflict: ['person_a', 'person_b', 'type'] }
    )
    expect(calls.map((c) => [c.op, c.columns])).toEqual([
      ['insert', 'id'],
      ['update', 'id, note'],
      ['delete', 'id'],
      ['upsert', 'id']
    ])
    expect(calls[0].payload).toEqual([{ full_name: 'An', gender: 'male' }])
    expect(calls[1].filters).toEqual([['eq', 'id', A]])
  })

  test('an update the user may not make returns no rows', async () => {
    const { gateway } = setup(() => ({ data: [] }))
    expect(
      await gateway.update('persons', { note: 'x' }, [eq('id', A)])
    ).toEqual([])
  })

  test('refuses unknown columns and writes without a filter before any request', async () => {
    const { gateway, calls } = setup()
    expect(
      await codeOf(gateway.select('persons', { columns: ['x)' as 'id'] }))
    ).toBe('missing_column')
    expect(
      await codeOf(
        gateway.select('persons', { where: [or(eq('a,b' as 'id', 1))] })
      )
    ).toBe('missing_column')
    expect(await codeOf(gateway.select('nowhere' as 'persons'))).toBe(
      'missing_table'
    )
    expect(await codeOf(gateway.update('persons', { note: 'x' }, []))).toBe(
      'invalid_query'
    )
    expect(await codeOf(gateway.remove('persons', []))).toBe('invalid_query')
    expect(calls).toEqual([])
  })

  test.each([
    ['23505', 'unique'],
    ['23503', 'foreign_key'],
    ['23514', 'check'],
    ['23502', 'not_null'],
    ['22P02', 'invalid_value'],
    ['42P01', 'missing_table'],
    ['PGRST205', 'missing_table'],
    ['42703', 'missing_column'],
    ['42501', 'permission'],
    ['GP001', 'rule'],
    ['XX000', 'unknown']
  ] as const)('names the database error %s as %s', async (code, expected) => {
    const { gateway } = setup(() => ({ error: { message: 'down', code } }))
    const err = await gateway.select('persons').catch((e: unknown) => e)
    expect(err).toBeInstanceOf(ConnectorError)
    expect(err).toMatchObject({ code: expected, message: 'down' })
    if (expected === 'rule') expect(err).toMatchObject({ rule: 'GP001' })
    expect(
      await codeOf(
        gateway.insert('persons', [{ full_name: 'An', gender: 'male' }])
      )
    ).toBe(expected)
  })

  test('a failed page fails the whole read', async () => {
    const rows = Array.from({ length: 1_500 }, (_, i) => ({ id: String(i) }))
    const { gateway } = setup((call) =>
      call.range && call.range[0] > 0
        ? { error: { message: 'page lost' } }
        : { data: rows }
    )
    expect(await codeOf(gateway.select('persons'))).toBe('unknown')
  })
})
