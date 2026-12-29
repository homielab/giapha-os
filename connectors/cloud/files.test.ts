import type { SupabaseClient } from '@supabase/supabase-js'
import { beforeEach, describe, expect, test } from 'bun:test'

import {
  fakeSupabase,
  type FakeCall
} from '@/connectors/cloud/testing/fakeSupabase'
import { AVATAR_SIGNED_URL_TTL_SECONDS } from '@/core/members/avatar'

import { ConnectorError } from '../errors'
import {
  clearSignedUrlCache,
  createCloudFiles,
  SIGNED_URL_REUSE_MIN_REMAINING_MS,
  SIGNED_URL_TTL_SECONDS
} from './files'

const DAY = AVATAR_SIGNED_URL_TTL_SECONDS * 1000

/** Storage that signs every path it is asked for; `n` numbers the requests. */
function signing(refuse: (call: FakeCall, n: number) => boolean = () => false) {
  let n = 0
  return fakeSupabase((call) => {
    n++
    if (refuse(call, n)) return { error: { message: 'denied' } }
    const [paths] = call.payload as [string[]]
    return {
      data: paths.map((path) => ({
        path,
        signedUrl: `https://signed/${n}/${path}`,
        error: null
      }))
    }
  })
}

const refs = (...paths: string[]) => paths.map((path) => ({ path }))

async function quietly<T>(run: () => Promise<T>): Promise<T> {
  const original = console.error
  console.error = () => {}
  try {
    return await run()
  } finally {
    console.error = original
  }
}

beforeEach(clearSignedUrlCache)

describe('cloud files: avatar addresses', () => {
  test('one request signs every path once, for a day', async () => {
    const { client, calls } = signing()
    const result = await createCloudFiles(client, () => 1000).urls(
      'avatars',
      refs('a.jpg', 'b.png', 'a.jpg', '')
    )
    expect(calls).toHaveLength(1)
    expect(calls[0].table).toBe('storage:avatars')
    expect(calls[0].payload).toEqual([
      ['a.jpg', 'b.png'],
      AVATAR_SIGNED_URL_TTL_SECONDS
    ])
    expect(result).toEqual({
      urls: {
        'a.jpg': 'https://signed/1/a.jpg',
        'b.png': 'https://signed/1/b.png'
      },
      expiresAt: 1000 + DAY
    })
  })

  test('no files: no request', async () => {
    const { client, calls } = signing()
    const result = await createCloudFiles(client).urls('avatars', [])
    expect(result.urls).toEqual({})
    expect(calls).toEqual([])
  })

  test('more than 1000 paths go in batches of 1000', async () => {
    const { client, calls } = signing()
    const paths = Array.from({ length: 2300 }, (_, i) => `${i}.jpg`)
    const { urls } = await createCloudFiles(client).urls(
      'avatars',
      refs(...paths)
    )
    expect(calls.map((c) => (c.payload as [string[]])[0].length)).toEqual([
      1000, 1000, 300
    ])
    expect(Object.keys(urls)).toHaveLength(2300)
  })

  test('the same URL comes back while half its life is left', async () => {
    const { client, calls } = signing()
    let now = 0
    const files = createCloudFiles(client, () => now)
    const first = await files.urls('avatars', refs('a.jpg'))

    now = DAY - SIGNED_URL_REUSE_MIN_REMAINING_MS
    const again = await files.urls('avatars', refs('a.jpg'))
    expect(again).toEqual(first)
    expect(calls).toHaveLength(1)

    now += 1
    const late = await files.urls('avatars', refs('a.jpg'))
    expect(late.urls['a.jpg']).toBe('https://signed/2/a.jpg')
    expect(late.expiresAt).toBe(now + DAY)
  })

  test('a new version of the file is signed again', async () => {
    const { client, calls } = signing()
    const files = createCloudFiles(client, () => 0)
    const ask = (version: string) =>
      files.urls('avatars', [{ path: 'a.jpg', version }])
    await ask('v1')
    await ask('v1')
    expect(calls).toHaveLength(1)
    expect((await ask('v2')).urls['a.jpg']).toBe('https://signed/2/a.jpg')
  })

  test('the result expires with its oldest URL', async () => {
    const { client } = signing()
    let now = 0
    const files = createCloudFiles(client, () => now)
    await files.urls('avatars', refs('old.jpg'))
    now = 60_000
    const mixed = await files.urls('avatars', refs('old.jpg', 'new.jpg'))
    expect(Object.keys(mixed.urls).sort()).toEqual(['new.jpg', 'old.jpg'])
    expect(mixed.expiresAt).toBe(DAY)
  })

  test('a file that cannot be signed is left out', async () => {
    const { client } = fakeSupabase(() => ({
      data: [
        { path: 'a.png', signedUrl: 'https://signed/a', error: null },
        { path: 'gone.png', signedUrl: null, error: 'Object not found' }
      ]
    }))
    const { urls } = await quietly(() =>
      createCloudFiles(client).urls('avatars', refs('a.png', 'gone.png'))
    )
    expect(urls).toEqual({ 'a.png': 'https://signed/a' })
  })

  test('a failed batch is left out and not remembered', async () => {
    const { client, calls } = signing((_call, n) => n === 2)
    const files = createCloudFiles(client, () => 0)
    const paths = Array.from({ length: 1500 }, (_, i) => `${i}.jpg`)
    const { urls } = await quietly(() => files.urls('avatars', refs(...paths)))
    expect(Object.keys(urls)).toHaveLength(1000)

    await files.urls('avatars', refs(...paths))
    expect((calls[2].payload as [string[]])[0]).toHaveLength(500)
  })

  test('when every request fails and nothing is known, it rejects', async () => {
    const { client } = signing(() => true)
    const error = await quietly(() =>
      createCloudFiles(client)
        .urls('avatars', refs('a.jpg'))
        .catch((err: unknown) => err)
    )
    expect(error).toBeInstanceOf(ConnectorError)
    expect((error as Error).message).toBe('denied')
  })
})

describe('cloud files: other buckets', () => {
  test('gallery URLs live an hour and are signed every time', async () => {
    const { client, calls } = signing()
    const files = createCloudFiles(client, () => 5)
    const first = await files.urls('gallery', refs('a.jpg'))
    const second = await files.urls('gallery', refs('a.jpg'))
    expect(calls).toHaveLength(2)
    expect(calls[0].table).toBe('storage:gallery')
    expect(calls[0].payload).toEqual([['a.jpg'], SIGNED_URL_TTL_SECONDS])
    expect(first.expiresAt).toBe(5 + SIGNED_URL_TTL_SECONDS * 1000)
    expect(second.urls['a.jpg']).toBe('https://signed/2/a.jpg')
  })

  test('an avatar and a gallery file of the same path do not share a URL', async () => {
    const { client } = signing()
    const files = createCloudFiles(client, () => 0)
    await files.urls('avatars', refs('a.jpg'))
    const gallery = await files.urls('gallery', refs('a.jpg'))
    expect(gallery.urls['a.jpg']).toBe('https://signed/2/a.jpg')
  })
})

describe('cloud files: download', () => {
  test('gives the content', async () => {
    const blob = new Blob(['x'], { type: 'image/png' })
    const { client, calls } = fakeSupabase(() => ({ data: blob }))
    expect(await createCloudFiles(client).download('avatars', 'a.png')).toBe(
      blob
    )
    expect(calls[0]).toMatchObject({
      table: 'storage:avatars',
      op: 'download',
      payload: ['a.png']
    })
  })

  test('a file that is not there, or may not be read, is null', async () => {
    const { client } = fakeSupabase(() => ({ error: { message: 'not found' } }))
    expect(
      await createCloudFiles(client).download('avatars', 'a.png')
    ).toBeNull()
  })

  test('a path that climbs out of the bucket is refused unasked', async () => {
    const { client, calls } = fakeSupabase(() => ({}))
    await expect(
      createCloudFiles(client).download('avatars', '../gallery/a.png')
    ).rejects.toBeInstanceOf(ConnectorError)
    expect(calls).toEqual([])
  })
})

test('a photo without a type of its own is sent with the type it was given', async () => {
  const sent: Blob[] = []
  const client = {
    storage: {
      from: () => ({
        upload: async (_path: string, body: Blob) => {
          sent.push(body)
          return { data: {}, error: null }
        }
      })
    }
  } as unknown as SupabaseClient
  await createCloudFiles(client).upload('gallery', 'a.png', new Blob(['x']), {
    contentType: 'image/png'
  })
  expect(sent[0].type).toBe('image/png')
  expect(await sent[0].text()).toBe('x')
})
