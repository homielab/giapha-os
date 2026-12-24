import { describe, expect, test } from 'bun:test'

import { fakeSupabase, type FakeResult } from '@/utils/testing/fakeSupabase'

import { ConnectorError } from '../errors'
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
