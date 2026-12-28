import { afterEach, beforeEach, describe, expect, test } from 'bun:test'

import { ConnectorError, type FileRef, type FileStore } from '@/connectors'
import {
  intercept,
  openSqlite,
  type TestConnector
} from '@/connectors/testing/sqlite'
import { NO_SIGNED_AVATAR_URLS } from '@/core/members/avatar'

import {
  removeMergedAvatar,
  signAvatarUrls,
  signAvatarUrlsWhereNeeded
} from '.'

let db: TestConnector

const LEGACY =
  'https://abc.supabase.co/storage/v1/object/public/avatars/p1_an.jpg'

const file = (path: string) => db.stored.set(`avatars/${path}`, new Blob(['x']))
const files = () => [...db.stored.keys()].sort()
const member = (avatar_url: string) =>
  db.gateway.insert('persons', [
    { full_name: 'An', gender: 'male', avatar_url }
  ])

async function quietly<T>(run: () => Promise<T>): Promise<T> {
  const original = console.error
  console.error = () => {}
  try {
    return await run()
  } finally {
    console.error = original
  }
}

beforeEach(async () => {
  db = await openSqlite()
})
afterEach(() => db.close())

describe('signAvatarUrls', () => {
  test('asks for the avatars bucket paths, with the row’s version', async () => {
    const asked: [string, readonly FileRef[]][] = []
    const recording: FileStore = {
      ...db.files,
      urls: async (bucket, refs) => {
        asked.push([bucket, refs])
        return { urls: { 'p1_an.jpg': 'https://signed/1' }, expiresAt: 9 }
      }
    }
    const result = await signAvatarUrls(recording, [
      { avatar_url: LEGACY, updated_at: 'v1' },
      { avatar_url: 'p3_chi.webp' },
      { avatar_url: null },
      { avatar_url: 'https://evil.example/a.png' },
      { avatar_url: '../secret.png' }
    ])
    expect(asked).toEqual([
      [
        'avatars',
        [
          { path: 'p1_an.jpg', version: 'v1' },
          { path: 'p3_chi.webp', version: undefined }
        ]
      ]
    ])
    expect(result).toEqual({
      urls: { 'p1_an.jpg': 'https://signed/1' },
      expiresAt: 9
    })
  })

  test('without avatars the file store is not asked', async () => {
    const never: FileStore = {
      ...db.files,
      urls: async () => {
        throw new Error('asked')
      }
    }
    expect(
      await signAvatarUrls(never, [{ avatar_url: null }, { avatar_url: '' }])
    ).toBe(NO_SIGNED_AVATAR_URLS)
  })

  test('never throws: a failure leaves every photo to /api/avatar', async () => {
    const down: FileStore = {
      ...db.files,
      urls: async () => {
        throw new ConnectorError('unknown', 'storage down')
      }
    }
    expect(
      await quietly(() => signAvatarUrls(down, [{ avatar_url: 'a.png' }]))
    ).toBe(NO_SIGNED_AVATAR_URLS)
  })
})

describe('signAvatarUrlsWhereNeeded', () => {
  const members = [{ avatar_url: 'p1_an.jpg' }, { avatar_url: 'p3_chi.webp' }]
  const counting = () => {
    const asked: number[] = []
    const files: FileStore = {
      ...db.files,
      urls: async (_bucket, refs) => {
        asked.push(refs.length)
        return { urls: { 'p1_an.jpg': 'local://1' }, expiresAt: 9 }
      }
    }
    return { asked, files }
  }

  test('with the avatar route (the web) nothing is asked', async () => {
    const { asked, files } = counting()
    for (const inProvider of [false, true]) {
      expect(
        await signAvatarUrlsWhereNeeded(files, members, {
          avatarRoute: true,
          inProvider
        })
      ).toBe(NO_SIGNED_AVATAR_URLS)
    }
    expect(asked).toEqual([])
  })

  test('below addresses a screen already holds nothing is asked again', async () => {
    const { asked, files } = counting()
    for (const avatarRoute of [false, true]) {
      expect(
        await signAvatarUrlsWhereNeeded(files, members, {
          avatarRoute,
          inProvider: true,
          wholeList: true
        })
      ).toBe(NO_SIGNED_AVATAR_URLS)
    }
    expect(asked).toEqual([])
  })

  test('a whole list is asked for at once with the avatar route too (the web)', async () => {
    const { asked, files } = counting()
    const result = await signAvatarUrlsWhereNeeded(files, members, {
      avatarRoute: true,
      inProvider: false,
      wholeList: true
    })
    expect(asked).toEqual([members.length])
    expect(result.urls).toEqual({ 'p1_an.jpg': 'local://1' })
  })

  test('without the route and alone, the whole list is asked for at once', async () => {
    const { asked, files } = counting()
    const result = await signAvatarUrlsWhereNeeded(files, members, {
      avatarRoute: false,
      inProvider: false
    })
    expect(asked).toEqual([members.length])
    expect(result.urls).toEqual({ 'p1_an.jpg': 'local://1' })
  })
})

describe('removeMergedAvatar', () => {
  test('removes the file nobody points at any more', async () => {
    file('p1_an.jpg')
    file('p2_binh.jpg')
    await member('p2_binh.jpg')
    expect(await removeMergedAvatar(db, LEGACY)).toEqual({ fileRemoved: true })
    expect(files()).toEqual(['avatars/p2_binh.jpg'])
  })

  test('keeps a file with `_` in its name that a member still points at', async () => {
    file('p1_an.jpg')
    await member(LEGACY)
    expect(await removeMergedAvatar(db, 'p1_an.jpg')).toEqual({
      fileRemoved: false
    })
    expect(files()).toEqual(['avatars/p1_an.jpg'])
  })

  test('`_` matches only itself: another member’s look-alike path does not keep it', async () => {
    file('p1_an.jpg')
    await member('p1Xan.jpg')
    expect(await removeMergedAvatar(db, 'p1_an.jpg')).toEqual({
      fileRemoved: true
    })
  })

  test('no avatar, or one outside the bucket: nothing to do', async () => {
    for (const value of [null, undefined, '', 'https://evil.example/a.png']) {
      expect(await removeMergedAvatar(db, value)).toEqual({
        fileRemoved: false
      })
    }
  })

  test('a failed lookup or removal is only reported', async () => {
    file('a.jpg')
    const gateway = intercept(db.gateway, (op) =>
      op === 'select' ? 'fail' : undefined
    )
    expect(
      await quietly(() => removeMergedAvatar({ ...db, gateway }, 'a.jpg'))
    ).toEqual({ fileRemoved: false })
    expect(files()).toEqual(['avatars/a.jpg'])

    const broken: FileStore = {
      ...db.files,
      remove: async () => {
        throw new ConnectorError('unknown', 'storage down')
      }
    }
    expect(
      await quietly(() => removeMergedAvatar({ ...db, files: broken }, 'a.jpg'))
    ).toEqual({ fileRemoved: false })
  })
})
