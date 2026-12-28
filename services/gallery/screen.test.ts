import { afterEach, beforeEach, describe, expect, test } from 'bun:test'

import { ConnectorError, type FileStore } from '@/connectors'
import { openSqlite, type TestConnector } from '@/connectors/testing/sqlite'
import { GallerySigningError } from '@/core/gallery/gallery'
import {
  galleryRepository,
  hallsRepository,
  personsRepository
} from '@/repositories'

import { loadGalleryPickers, loadGalleryScreen } from '.'

let db: TestConnector
let logged: typeof console.error

beforeEach(async () => {
  db = await openSqlite()
  logged = console.error
  console.error = () => {}
})
afterEach(() => {
  console.error = logged
  db.close()
})

async function member(full_name: string) {
  return (await personsRepository(db.gateway).create({
    full_name,
    gender: 'male'
  }))!
}

async function photo(image_url: string, taggedIds: string[] = []) {
  const [{ id }] = await db.gateway.insert('gallery_items', [
    { title: image_url, image_url }
  ])
  db.stored.set(`gallery/${image_url}`, new Blob(['x']))
  if (taggedIds.length)
    await galleryRepository(db.gateway).addTags(id, taggedIds)
  return id
}

describe('the gallery screen', () => {
  test('a page holds the photos with an address and the members tagged in them', async () => {
    const an = await member('An')
    const tagged = await photo('a.jpg', [an.id])
    await photo('b.jpg')

    const all = await loadGalleryScreen(db, 1, null)
    expect(all.total).toBe(2)
    expect(all.items.every((item) => item.image_url)).toBe(true)
    expect(all.items.find((item) => item.id === tagged)?.person_ids).toEqual([
      an.id
    ])

    const hers = await loadGalleryScreen(db, 1, an.id)
    expect(hers.items.map((item) => item.id)).toEqual([tagged])
    expect(hers.total).toBe(1)
  })

  test('no address for any photo rejects, so the screen can say so', async () => {
    await photo('a.jpg')
    const files = new Proxy(db.files, {
      get: (target, method: keyof FileStore) =>
        method === 'urls'
          ? async () => {
              throw new ConnectorError('unknown', 'storage down')
            }
          : target[method]
    })
    await expect(
      loadGalleryScreen({ ...db, files }, 1, null)
    ).rejects.toBeInstanceOf(GallerySigningError)
  })

  test('the pickers offer every member by name and the halls, if any', async () => {
    await member('Bình')
    await member('An')
    expect(await loadGalleryPickers(db.gateway)).toMatchObject({
      persons: [{ full_name: 'An' }, { full_name: 'Bình' }],
      halls: []
    })
    const halls = hallsRepository(db.gateway)
    const branch = await halls.create({ name: 'Nhà thờ chi', sort_order: 1 })
    const main = await halls.create({ name: 'Từ đường' })
    expect((await loadGalleryPickers(db.gateway)).halls).toEqual([
      { id: main!, name: 'Từ đường' },
      { id: branch!, name: 'Nhà thờ chi' }
    ])
  })

  test('the pickers read a member’s photo only when asked for it', async () => {
    await db.gateway.insert('persons', [
      { full_name: 'An', gender: 'male', avatar_url: 'p1_an.jpg' }
    ])
    const [plain] = (await loadGalleryPickers(db.gateway)).persons
    expect(plain).not.toHaveProperty('avatar_url')
    expect(plain).not.toHaveProperty('updated_at')

    const [shown] = (await loadGalleryPickers(db.gateway, { photos: true }))
      .persons
    expect(shown.avatar_url).toBe('p1_an.jpg')
    expect(shown.updated_at).toBeTruthy()
  })
})
