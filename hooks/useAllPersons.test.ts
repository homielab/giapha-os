import { describe, expect, test } from 'bun:test'

import { createCloudGateway } from '@/connectors/cloud'
import { PARALLEL_PAGES } from '@/connectors/cloud/fetchAll'
import { fakeSupabase } from '@/connectors/cloud/testing/fakeSupabase'

import { forgetPersons, loadAllPersons } from './useAllPersons'

const rows = (n: number) =>
  Array.from({ length: n }, (_, i) => ({ id: String(i), full_name: `P${i}` }))

test('a replaced tree leaves nobody to pick until the new list is read', () => {
  const persons = rows(3) as Parameters<typeof forgetPersons>[0]['persons']
  expect(forgetPersons({ persons, error: null, loading: false })).toEqual({
    persons: [],
    error: null,
    loading: true
  })
})

describe('loadAllPersons', () => {
  test('pages past 1000 rows', async () => {
    // the fake answers each page with its range of the 1005 rows
    const { client, calls } = fakeSupabase(() => ({ data: rows(1005) }))
    const persons = await loadAllPersons(createCloudGateway(client))
    expect(persons).toHaveLength(1005)
    // The full first page, then one parallel batch.
    expect(calls).toHaveLength(1 + PARALLEL_PAGES)
  })

  test('rejects when a later page fails, so no partial list is shown', async () => {
    let page = 0
    const { client } = fakeSupabase(() =>
      page++ === 0 ? { data: rows(1000) } : { error: { message: 'boom' } }
    )
    await expect(loadAllPersons(createCloudGateway(client))).rejects.toThrow(
      'boom'
    )
  })
})
