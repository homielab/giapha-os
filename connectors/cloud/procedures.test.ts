import { describe, expect, test } from 'bun:test'

import {
  fakeSupabase,
  type FakeResult
} from '@/connectors/cloud/testing/fakeSupabase'

import { ConnectorError, type ConnectorErrorCode } from '../errors'
import { createCloudFiles } from './files'
import { createCloudProcedures } from './procedures'

const A = '11111111-1111-4111-8111-111111111111'

async function codeOf(promise: Promise<unknown>) {
  const err = await promise.then(
    () => null,
    (e: unknown) => e
  )
  expect(err).toBeInstanceOf(ConnectorError)
  return (err as ConnectorError).code
}

describe('cloud procedures', () => {
  const updates = [
    { id: A, generation: 2 },
    { id: A, generation: 3 }
  ]
  const run = (result: FakeResult) => {
    const { client, calls } = fakeSupabase(() => result)
    return {
      calls,
      done: createCloudProcedures(client).updateGenerations(updates)
    }
  }

  test('updateGenerations calls the function and returns its row count', async () => {
    const { calls, done } = run({ data: 1 })
    expect(await done).toBe(1)
    expect(calls).toHaveLength(1)
    expect(calls[0].table).toBe('rpc:update_generations')
    expect(calls[0].payload).toEqual({ updates })
  })

  test('a function that returns no count counts every row sent', async () => {
    expect(await run({ data: null }).done).toBe(updates.length)
  })

  test('a database without the function reports missing_procedure', async () => {
    for (const code of ['PGRST202', '42883']) {
      expect(await codeOf(run({ error: { message: 'x', code } }).done)).toBe(
        'missing_procedure'
      )
    }
  })

  test('any other failure keeps its own code', async () => {
    expect(
      await codeOf(run({ error: { message: 'x', code: '42501' } }).done)
    ).toBe('permission')
  })
})

describe('cloud restore, import and merge', () => {
  const payload = {
    version: 1,
    counts: {
      persons: 0,
      relationships: 0,
      person_details_private: 0,
      custom_events: 0
    },
    persons: [],
    relationships: [],
    person_details_private: [],
    custom_events: []
  }
  const on = (result: FakeResult) => {
    const { client, calls } = fakeSupabase(() => result)
    return { calls, procedures: createCloudProcedures(client) }
  }

  test('restoreBackup sends the tree and leaves the halls and settings to the caller', async () => {
    const { calls, procedures } = on({ data: payload.counts })
    const extras = { settings: { introduction: 'x', kinship_terms: {} } }
    expect(await procedures.restoreBackup(payload, extras)).toEqual({
      counts: payload.counts,
      extrasRestored: false
    })
    expect(calls).toHaveLength(1)
    expect(calls[0].table).toBe('rpc:restore_backup')
    expect(calls[0].payload).toEqual({ payload })
  })

  test('appendImport and mergePersons call their functions', async () => {
    const append = on({ data: payload.counts })
    expect(await append.procedures.appendImport(payload)).toEqual(
      payload.counts
    )
    expect(append.calls[0].table).toBe('rpc:append_import')

    const summary = {
      relationships_moved: 1,
      relationships_dropped: 0,
      details_fields_filled: 0,
      person_fields_filled: 2
    }
    const merge = on({ data: summary })
    expect(await merge.procedures.mergePersons(A, 'b')).toEqual(summary)
    expect(merge.calls[0].table).toBe('rpc:merge_persons')
    expect(merge.calls[0].payload).toEqual({ keep_id: A, drop_id: 'b' })
  })

  test('what the functions refuse keeps its meaning', async () => {
    const refusals: Record<string, ConnectorErrorCode> = {
      PGRST202: 'missing_procedure',
      '42501': 'permission',
      '22023': 'invalid_value',
      P0002: 'conflict',
      '23503': 'foreign_key'
    }
    for (const [code, expected] of Object.entries(refusals)) {
      const { procedures } = on({ error: { message: 'x', code } })
      expect(await codeOf(procedures.restoreBackup(payload))).toBe(expected)
      expect(await codeOf(procedures.appendImport(payload))).toBe(expected)
      expect(await codeOf(procedures.mergePersons(A, 'b'))).toBe(expected)
    }
  })
})

describe('cloud files', () => {
  test('upload replaces the file at the path', async () => {
    const { client, calls } = fakeSupabase(() => ({}))
    const file = new Blob(['a'])
    await createCloudFiles(client).upload('avatars', 'a/b.jpg', file, {
      contentType: 'image/jpeg'
    })
    expect(calls[0].table).toBe('storage:avatars')
    expect(calls[0].op).toBe('upload')
    expect(calls[0].payload).toEqual([
      'a/b.jpg',
      file,
      { upsert: true, contentType: 'image/jpeg' }
    ])
  })

  test('a gallery upload never replaces a file', async () => {
    const { client, calls } = fakeSupabase(() => ({}))
    const file = new Blob(['a'])
    await createCloudFiles(client).upload('gallery', '1-a.jpg', file, {
      contentType: 'image/jpeg'
    })
    expect(calls[0].payload).toEqual([
      '1-a.jpg',
      file,
      { upsert: false, contentType: 'image/jpeg' }
    ])
  })

  test('remove sends the paths', async () => {
    const { client, calls } = fakeSupabase(() => ({}))
    await createCloudFiles(client).remove('avatars', ['a/b.jpg', 'c.jpg'])
    expect(calls[0].op).toBe('remove')
    expect(calls[0].payload).toEqual([['a/b.jpg', 'c.jpg']])
  })

  test('a failed upload or removal throws', async () => {
    const { client } = fakeSupabase(() => ({ error: { message: 'denied' } }))
    const files = createCloudFiles(client)
    expect(
      await codeOf(
        files.upload('avatars', 'a.jpg', new Blob(['a']), {
          contentType: 'image/jpeg'
        })
      )
    ).toBe('unknown')
    expect(await codeOf(files.remove('avatars', ['a.jpg']))).toBe('unknown')
  })
})
