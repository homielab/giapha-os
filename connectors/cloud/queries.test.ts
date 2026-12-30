import { describe, expect, test } from 'bun:test'

import { fakeSupabase } from '@/connectors/cloud/testing/fakeSupabase'

import { ConnectorError } from '../errors'
import { createCloudQueries } from './queries'

// How the named queries talk to Supabase: request counts, chunks and pages. What they
// answer is in connectors/contract.

const uuid = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`

describe('cloud queries: requests', () => {
  test('the links of a member are two requests sent together', async () => {
    let open = 0
    let most = 0
    const { client, calls } = fakeSupabase(async () => {
      most = Math.max(most, ++open)
      await Promise.resolve()
      open--
      return { data: [] }
    })
    await createCloudQueries(client).linksOfPerson(uuid(1))
    expect(calls.map((c) => c.filters)).toEqual([
      [['eq', 'person_a', uuid(1)]],
      [['eq', 'person_b', uuid(1)]]
    ])
    expect(calls[0].columns).toContain('target:persons!person_b(id, full_name')
    expect(calls[1].columns).toContain('target:persons!person_a(id, full_name')
    // The member at the other end comes with the list columns only.
    expect(calls[0].columns).not.toContain('(*')
    expect(most).toBe(2)
  })

  test('300 members: marriages are asked in chunks of 200 ids', async () => {
    const { client, calls } = fakeSupabase(() => ({ data: [] }))
    const ids = Array.from({ length: 300 }, (_, i) => uuid(i))
    await createCloudQueries(client).marriagesOf(ids)
    const lists = calls.map(
      (c) => /person_a\.in\.\(([^)]*)\)/.exec(String(c.filters[1][2]))![1]
    )
    expect(lists.map((list) => list.split(',').length)).toEqual([200, 100])
    expect(calls[0].filters[0]).toEqual(['eq', 'type', 'marriage'])
    expect(calls[0].order).toEqual([['id', undefined]])
  })

  test('1200 marriages are read past the 1000-row page', async () => {
    const all = Array.from({ length: 1200 }, (_, i) => ({
      id: uuid(i),
      type: 'marriage',
      note: null,
      created_at: null,
      person_a: uuid(1),
      person_b: uuid(5000 + i),
      person_a_data: null,
      person_b_data: null
    }))
    const { client, calls } = fakeSupabase(() => ({ data: all }))
    const rows = await createCloudQueries(client).marriagesOf([uuid(1)])
    expect(rows).toHaveLength(1200)
    expect(new Set(rows.map((row) => row.id)).size).toBe(1200)
    expect(calls.length).toBeGreaterThan(1)
    expect(calls[0].range).toEqual([0, 999])
  })

  test('no members: no request', async () => {
    const { client, calls } = fakeSupabase(() => ({ data: [] }))
    const queries = createCloudQueries(client)
    expect(await queries.marriagesOf([])).toEqual([])
    expect(await queries.countChildLinks([])).toBe(0)
    expect(calls).toEqual([])
  })

  test('children are counted by the database, without rows', async () => {
    const { client, calls } = fakeSupabase(() => ({ count: 7 }))
    expect(await createCloudQueries(client).countChildLinks([uuid(1)])).toBe(7)
    expect(calls[0].selectOptions).toEqual({ count: 'exact', head: true })
    expect(calls[0].filters).toEqual([
      ['in', 'type', ['biological_child', 'adopted_child']],
      ['in', 'person_a', [uuid(1)]]
    ])
  })

  test('a gallery page is one ranged request with its count', async () => {
    const { client, calls } = fakeSupabase(() => ({ data: [], count: 0 }))
    await createCloudQueries(client).galleryPage({ limit: 24, offset: 48 })
    expect(calls).toHaveLength(1)
    expect(calls[0]).toMatchObject({
      table: 'gallery_items',
      columns: '*',
      selectOptions: { count: 'exact', head: false },
      range: [48, 71],
      order: [
        ['event_date', { ascending: false, nullsFirst: false }],
        ['created_at', { ascending: false }],
        ['id', { ascending: true }]
      ]
    })
  })

  test('a database error is a ConnectorError', async () => {
    const { client } = fakeSupabase(() => ({
      error: { message: 'no such table', code: '42P01' }
    }))
    const queries = createCloudQueries(client)
    for (const run of [
      () => queries.linksOfPerson(uuid(1)),
      () => queries.marriagesOf([uuid(1)]),
      () => queries.countChildLinks([uuid(1)]),
      () => queries.galleryPage({ limit: 1, offset: 0 }),
      // Past the end is only an answer on a later page.
      () => queries.galleryPage({ limit: 1, offset: 5 })
    ]) {
      const error = await run().catch((err: unknown) => err)
      expect(error).toBeInstanceOf(ConnectorError)
      expect((error as ConnectorError).code).toBe('missing_table')
    }
  })
})
