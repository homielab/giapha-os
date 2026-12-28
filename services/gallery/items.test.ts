import { afterEach, beforeEach, describe, expect, test } from 'bun:test'

import { ConnectorError, type FileStore } from '@/connectors'
import {
  intercept,
  openSqlite,
  type TestConnector
} from '@/connectors/testing/sqlite'
import {
  GALLERY_PAGE_SIZE,
  GalleryItemNotDeletedError,
  GallerySigningError,
  MEMBER_PHOTOS_SHOWN
} from '@/core/gallery/gallery'
import { galleryRepository } from '@/repositories'
import { GalleryItemNotUpdatedError } from '@/utils/writeErrors'

import {
  deleteGalleryItem,
  InvalidImageError,
  loadGalleryPage,
  loadMemberPhotos,
  saveGalleryItem,
  setGalleryItemHall,
  signGalleryRows,
  uploadGalleryImage
} from '.'

let db: TestConnector

const file = (path: string) => db.stored.set(`gallery/${path}`, new Blob(['x']))
const files = () => [...db.stored.keys()].sort()

/** A photo row pointing at `image_url`, with its file when `stored`. */
async function photo(image_url: string, stored = true) {
  const [{ id }] = await db.gateway.insert('gallery_items', [
    { title: image_url, image_url }
  ])
  if (stored) file(image_url)
  return { id, image_url }
}

async function photos(count: number) {
  await db.gateway.insert(
    'gallery_items',
    Array.from({ length: count }, (_, i) => ({
      title: `photo ${i}`,
      image_url: `${i}.jpg`,
      created_at: new Date(Date.UTC(2024, 0, 1, 0, i)).toISOString()
    }))
  )
}

/** The files of the test connector, with some calls failing. */
const failing = (...methods: (keyof FileStore)[]): FileStore =>
  new Proxy(db.files, {
    get: (target, method: keyof FileStore) =>
      methods.includes(method)
        ? async () => {
            throw new ConnectorError('unknown', 'storage down')
          }
        : target[method]
  })

async function quietly<T>(run: () => Promise<T>): Promise<T> {
  const original = console.error
  console.error = () => {}
  try {
    return await run()
  } finally {
    console.error = original
  }
}

const fields = { title: 'Tết', description: null, event_date: '2024-02-10' }
const JPEG = [0xff, 0xd8, 0xff, 0xe0, 0, 0x10, 0x4a, 0x46, 0x49, 0x46, 0, 1]
const WEBP = [0x52, 0x49, 0x46, 0x46, 0x24, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]
function fileOf(bytes: number[], name: string, type: string, size?: number) {
  const body = new Uint8Array(size ?? bytes.length)
  body.set(bytes)
  return new File([body], name, { type })
}

beforeEach(async () => {
  db = await openSqlite()
})
afterEach(() => db.close())

describe('loadGalleryPage', () => {
  test('a page holds its photos, newest first, with their addresses', async () => {
    await photos(GALLERY_PAGE_SIZE + 6)
    const first = await loadGalleryPage(db, 1)
    expect(first.items).toHaveLength(GALLERY_PAGE_SIZE)
    expect(first).toMatchObject({ page: 1, pageCount: 2 })
    expect(first.total).toBe(GALLERY_PAGE_SIZE + 6)
    const newest = `${GALLERY_PAGE_SIZE + 5}.jpg`
    expect(first.items[0]).toMatchObject({
      storage_path: newest,
      image_url: `memory://files/gallery/${newest}`,
      image_error: false
    })

    const second = await loadGalleryPage(db, 2)
    expect(second.items).toHaveLength(6)
    expect(second.items.at(-1)?.storage_path).toBe('0.jpg')
  })

  test('no photos: an empty first page', async () => {
    expect(await loadGalleryPage(db, 1)).toEqual({
      items: [],
      page: 1,
      pageCount: 1,
      total: 0
    })
    expect((await loadGalleryPage(db, 7)).page).toBe(1)
  })

  test('a page past the end falls back to the last page', async () => {
    await photos(GALLERY_PAGE_SIZE + 6)
    const page = await loadGalleryPage(db, 9)
    expect(page.page).toBe(2)
    expect(page.items).toHaveLength(6)
  })

  test('with a member, only the photos they are tagged in', async () => {
    const [{ id: person }] = await db.gateway.insert('persons', [
      { full_name: 'An', gender: 'male' }
    ])
    const tagged = await photo('tagged.jpg')
    await photo('other.jpg')
    await galleryRepository(db.gateway).addTags(tagged.id, [person])

    const page = await loadGalleryPage(db, 1, person)
    expect(page.items.map((item) => item.id)).toEqual([tagged.id])
    expect(page.total).toBe(1)
    expect((await loadGalleryPage(db, 1, null)).total).toBe(2)
  })

  test('when no address can be made, it throws and names the bucket', async () => {
    await photos(2)
    const broken = { ...db, files: failing('urls') }
    const error = await quietly(() =>
      loadGalleryPage(broken, 1).catch((err: unknown) => err)
    )
    expect(error).toBeInstanceOf(GallerySigningError)
    expect((error as Error).message).toContain('storage down')
    expect((error as Error).message).toContain('"gallery"')
  })
})

describe('signGalleryRows', () => {
  test('keeps the storage path of old full URLs', async () => {
    const [item] = await signGalleryRows(db.files, [
      {
        id: '1',
        title: 'old',
        description: null,
        event_date: null,
        created_at: '2024-01-01T00:00:00.000Z',
        created_by: null,
        image_url:
          'https://abc.supabase.co/storage/v1/object/public/gallery/trip/a.jpg'
      }
    ])
    expect(item.storage_path).toBe('trip/a.jpg')
    expect(item.image_url).toBe('memory://files/gallery/trip/a.jpg')
  })

  test('a photo without an address is marked, the others are normal', async () => {
    const partial: FileStore = {
      ...db.files,
      urls: async () => ({ urls: { 'a.jpg': 'https://x/a' }, expiresAt: 1 })
    }
    const rows = [await photo('a.jpg'), await photo('gone.jpg')].map((p) => ({
      ...p,
      title: p.image_url,
      description: null,
      event_date: null,
      created_at: '2024-01-01T00:00:00.000Z',
      created_by: null
    }))
    const items = await signGalleryRows(partial, rows)
    expect(items.map((i) => [i.image_url, i.image_error])).toEqual([
      ['https://x/a', false],
      ['', true]
    ])
  })

  test('no rows: the file store is not asked', async () => {
    expect(await signGalleryRows(failing('urls'), [])).toEqual([])
  })
})

describe('loadMemberPhotos', () => {
  test('the newest photos of the member and how many there are', async () => {
    const [{ id: person }] = await db.gateway.insert('persons', [
      { full_name: 'An', gender: 'male' }
    ])
    await photos(MEMBER_PHOTOS_SHOWN + 3)
    const rows = await db.gateway.select('gallery_items', { columns: ['id'] })
    for (const row of rows) {
      await galleryRepository(db.gateway).addTags(row.id, [person])
    }
    const result = await loadMemberPhotos(db, person)
    expect(result.items).toHaveLength(MEMBER_PHOTOS_SHOWN)
    expect(result.total).toBe(MEMBER_PHOTOS_SHOWN + 3)
  })

  test('never throws: a failure shows no photos', async () => {
    const broken = {
      files: db.files,
      queries: {
        ...db.queries,
        galleryPage: async () => {
          throw new ConnectorError('missing_table', 'gallery_item_persons')
        }
      }
    }
    expect(
      await quietly(() => loadMemberPhotos(broken, crypto.randomUUID()))
    ).toEqual({ items: [], total: 0 })
  })
})

describe('deleteGalleryItem', () => {
  test('deletes the row, then the file', async () => {
    const item = await photo('1700_a.jpg')
    expect(await deleteGalleryItem(db, item)).toEqual({ fileRemoved: true })
    expect(await db.gateway.count('gallery_items')).toBe(0)
    expect(files()).toEqual([])
  })

  test('keeps the file while another row points at it', async () => {
    const item = await photo('shared_1.jpg')
    await photo('shared_1.jpg')
    expect(await deleteGalleryItem(db, item)).toEqual({ fileRemoved: false })
    expect(files()).toEqual(['gallery/shared_1.jpg'])
  })

  test('a file with `_` in its name that an old full URL still points at is kept', async () => {
    const item = await photo('trip_2024_a.jpg')
    await photo(
      'https://abc.supabase.co/storage/v1/object/public/gallery/trip_2024_a.jpg',
      false
    )
    expect(await deleteGalleryItem(db, item)).toEqual({ fileRemoved: false })
    expect(files()).toEqual(['gallery/trip_2024_a.jpg'])
  })

  test('`_` and `%` in a file name match only themselves', async () => {
    // As SQL wildcards, `a_1%.jpg` would match both of these rows.
    await photo('aX1.jpg')
    await photo('a_1-copy.jpg')
    const item = await photo('a_1%.jpg')
    expect(await deleteGalleryItem(db, item)).toEqual({ fileRemoved: true })
    expect(files()).toEqual(['gallery/aX1.jpg', 'gallery/a_1-copy.jpg'])
  })

  test('a failed lookup keeps the file', async () => {
    const item = await photo('a.jpg')
    const gateway = intercept(db.gateway, (op) =>
      op === 'select' ? 'fail' : undefined
    )
    expect(
      await quietly(() => deleteGalleryItem({ ...db, gateway }, item))
    ).toEqual({ fileRemoved: false })
    expect(files()).toEqual(['gallery/a.jpg'])
  })

  test('zero rows (the user may not) throws and keeps the file', async () => {
    const item = await photo('a.jpg')
    const gateway = intercept(db.gateway, (op) =>
      op === 'remove' ? 'refuse' : undefined
    )
    await expect(
      deleteGalleryItem({ ...db, gateway }, item)
    ).rejects.toBeInstanceOf(GalleryItemNotDeletedError)
    expect(files()).toEqual(['gallery/a.jpg'])
  })

  test('a database error throws and keeps the file', async () => {
    const item = await photo('a.jpg')
    const gateway = intercept(db.gateway, (op) =>
      op === 'remove' ? 'fail' : undefined
    )
    await expect(
      deleteGalleryItem({ ...db, gateway }, item)
    ).rejects.toBeInstanceOf(ConnectorError)
    expect(files()).toEqual(['gallery/a.jpg'])
  })

  test('a file error after the row is gone is only reported', async () => {
    const item = await photo('a.jpg')
    const broken = { ...db, files: failing('remove') }
    expect(await quietly(() => deleteGalleryItem(broken, item))).toEqual({
      fileRemoved: false
    })
    expect(await db.gateway.count('gallery_items')).toBe(0)
  })
})

describe('saveGalleryItem', () => {
  const read = async (id: string) =>
    (await db.gateway.select('gallery_items')).find((row) => row.id === id)!

  test('an insert returns the id of the new row and removes nothing', async () => {
    file('new.jpg')
    const id = await saveGalleryItem(db, {
      fields,
      imagePath: 'new.jpg',
      uploadedPath: 'new.jpg'
    })
    expect(await read(id!)).toMatchObject({
      title: 'Tết',
      event_date: '2024-02-10',
      image_url: 'new.jpg',
      created_by: null
    })
    expect(files()).toEqual(['gallery/new.jpg'])
  })

  test('removes the old file after the update succeeds', async () => {
    const initialData = await photo('old_1.jpg')
    file('new.jpg')
    const id = await saveGalleryItem(db, {
      initialData,
      fields,
      imagePath: 'new.jpg',
      uploadedPath: 'new.jpg'
    })
    expect(id).toBe(initialData.id)
    expect((await read(id!)).image_url).toBe('new.jpg')
    expect(files()).toEqual(['gallery/new.jpg'])
  })

  test('keeps the old file while another row points at it', async () => {
    const initialData = await photo('old_1.jpg')
    await photo('old_1.jpg')
    file('new.jpg')
    await saveGalleryItem(db, {
      initialData,
      fields,
      imagePath: 'new.jpg',
      uploadedPath: 'new.jpg'
    })
    expect(files()).toEqual(['gallery/new.jpg', 'gallery/old_1.jpg'])
  })

  test('removes nothing when the path stays the same', async () => {
    const initialData = await photo('same.jpg')
    await saveGalleryItem(db, { initialData, fields, imagePath: 'same.jpg' })
    expect((await read(initialData.id)).title).toBe('Tết')
    expect(files()).toEqual(['gallery/same.jpg'])
  })

  test('a failed removal of the old file does not fail the save', async () => {
    const initialData = await photo('old.jpg')
    const broken = { ...db, files: failing('remove') }
    const id = await quietly(() =>
      saveGalleryItem(broken, { initialData, fields, imagePath: 'new.jpg' })
    )
    expect(id).toBe(initialData.id)
  })

  test('removes the new file when the write fails or touches no row', async () => {
    for (const verdict of ['fail', 'refuse'] as const) {
      const initialData = await photo(`old-${verdict}.jpg`)
      file('new.jpg')
      const gateway = intercept(db.gateway, (op) =>
        op === 'update' ? verdict : undefined
      )
      await expect(
        saveGalleryItem(
          { ...db, gateway },
          { initialData, fields, imagePath: 'new.jpg', uploadedPath: 'new.jpg' }
        )
      ).rejects.toBeInstanceOf(
        verdict === 'fail' ? ConnectorError : GalleryItemNotUpdatedError
      )
      expect(files()).not.toContain('gallery/new.jpg')
      expect(files()).toContain(`gallery/old-${verdict}.jpg`)
    }
  })

  test('removes the new file when the insert fails', async () => {
    file('new.jpg')
    const gateway = intercept(db.gateway, (op) =>
      op === 'insert' ? 'fail' : undefined
    )
    await expect(
      saveGalleryItem(
        { ...db, gateway },
        { fields, imagePath: 'new.jpg', uploadedPath: 'new.jpg' }
      )
    ).rejects.toBeInstanceOf(ConnectorError)
    expect(files()).toEqual([])
  })

  test('a failed update without a new upload removes nothing', async () => {
    const initialData = await photo('old.jpg')
    const gateway = intercept(db.gateway, (op) =>
      op === 'update' ? 'fail' : undefined
    )
    await expect(
      saveGalleryItem(
        { ...db, gateway },
        { initialData, fields, imagePath: 'old.jpg' }
      )
    ).rejects.toBeInstanceOf(ConnectorError)
    expect(files()).toEqual(['gallery/old.jpg'])
  })
})

describe('setGalleryItemHall', () => {
  test('marks and unmarks a photo; false when there is no such photo', async () => {
    const [{ id: hall }] = await db.gateway.insert('ancestral_halls', [
      { name: 'Nhà thờ họ' }
    ])
    const item = await photo('a.jpg')
    expect(await setGalleryItemHall(db, item.id, hall)).toBe(true)
    expect(
      await galleryRepository(db.gateway).listOfHall(hall, 5)
    ).toHaveLength(1)
    expect(await setGalleryItemHall(db, item.id, null)).toBe(true)
    expect(await setGalleryItemHall(db, crypto.randomUUID(), hall)).toBe(false)
  })
})

describe('uploadGalleryImage', () => {
  test('invalid files never reach storage', async () => {
    const renamed = new File(['plain text'], 'x.jpg', { type: 'image/jpeg' })
    const big = fileOf(JPEG, 'big.jpg', 'image/jpeg', 12 * 1024 * 1024)
    for (const bad of [renamed, big]) {
      const { path, error } = await quietly(() =>
        uploadGalleryImage(db.files, bad)
      )
      expect(path).toBeNull()
      expect(error).toBeInstanceOf(InvalidImageError)
    }
    expect(files()).toEqual([])
  })

  test('valid files are stored under a new name with the detected extension', async () => {
    const seen: unknown[] = []
    const recording: FileStore = {
      ...db.files,
      upload: async (...args) => {
        seen.push(args[3])
        return db.files.upload(...args)
      }
    }
    const { path, error } = await uploadGalleryImage(
      recording,
      fileOf(WEBP, 'holiday.JPG', 'image/webp')
    )
    expect(error).toBeNull()
    expect(path).toMatch(/^\d+-[a-z0-9]+\.webp$/)
    expect(files()).toEqual([`gallery/${path}`])
    expect(seen).toEqual([{ contentType: 'image/webp' }])
  })

  test('a failed upload is returned, not thrown', async () => {
    const { path, error } = await quietly(() =>
      uploadGalleryImage(failing('upload'), fileOf(JPEG, 'a.jpg', 'image/jpeg'))
    )
    expect(path).toBeNull()
    expect(error).toBeInstanceOf(ConnectorError)
  })
})
