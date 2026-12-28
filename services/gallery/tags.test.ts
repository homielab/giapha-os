import { afterEach, beforeEach, describe, expect, test } from 'bun:test'

import { eq } from '@/connectors'
import {
  intercept,
  openSqlite,
  type TestConnector
} from '@/connectors/testing/sqlite'
import type { GalleryItem } from '@/core/types'
import { galleryRepository, personsRepository } from '@/repositories'

import { attachGalleryTags, GalleryTagsNotSavedError, saveGalleryTags } from '.'

let db: TestConnector
const gallery = () => galleryRepository(db.gateway)
const tagged = async (itemId: string) =>
  (await gallery().listTagged(itemId)).sort()

async function photo(title: string) {
  const [{ id }] = await db.gateway.insert('gallery_items', [
    { title, image_url: `${title}.jpg` }
  ])
  const [row] = await db.gateway.select('gallery_items', {
    where: [eq('id', id)]
  })
  return row as GalleryItem
}

async function member(name: string) {
  const row = await personsRepository(db.gateway).create({
    full_name: name,
    gender: 'female'
  })
  return row!.id
}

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

describe('attachGalleryTags', () => {
  test('gives each photo of the page its tagged members', async () => {
    const [a, b, c] = [await member('A'), await member('B'), await member('C')]
    const [one, two, three] = [
      await photo('one'),
      await photo('two'),
      await photo('three')
    ]
    await gallery().addTags(one.id, [a, b])
    await gallery().addTags(two.id, [c])

    const items = await attachGalleryTags(db.gateway, [one, two, three])
    expect(items.map((item) => [...(item.person_ids ?? [])].sort())).toEqual([
      [a, b].sort(),
      [c],
      []
    ])
    expect(items.map((item) => item.title)).toEqual(['one', 'two', 'three'])
  })

  test('an empty page needs no read', async () => {
    const failing = intercept(db.gateway, () => 'fail')
    expect(await attachGalleryTags(failing, [])).toEqual([])
  })

  test('a failed read leaves the photos untagged instead of failing', async () => {
    const one = await photo('one')
    await gallery().addTags(one.id, [await member('A')])
    const items = await quietly(() =>
      attachGalleryTags(
        intercept(db.gateway, () => 'fail'),
        [one]
      )
    )
    expect(items[0].person_ids).toEqual([])
  })
})

describe('saveGalleryTags', () => {
  test('adds the new tags and removes the ones that went', async () => {
    const [a, b, c] = [await member('A'), await member('B'), await member('C')]
    const item = await photo('one')
    const other = await photo('other')
    await gallery().addTags(item.id, [a, b])
    await gallery().addTags(other.id, [a])

    await saveGalleryTags(db.gateway, item.id, [b, c, c])
    expect(await tagged(item.id)).toEqual([b, c].sort())
    expect(await tagged(other.id)).toEqual([a])
  })

  test('writes nothing when the tags did not change', async () => {
    const [a, b] = [await member('A'), await member('B')]
    const item = await photo('one')
    await gallery().addTags(item.id, [a, b])
    const readOnly = intercept(db.gateway, (operation) =>
      operation === 'select' ? undefined : 'fail'
    )
    await saveGalleryTags(readOnly, item.id, [b, a, a])
    expect(await tagged(item.id)).toEqual([a, b].sort())
  })

  test('untagging everyone leaves no tag', async () => {
    const item = await photo('one')
    await gallery().addTags(item.id, [await member('A'), await member('B')])
    await saveGalleryTags(db.gateway, item.id, [])
    expect(await tagged(item.id)).toEqual([])
  })

  test('a removal that removed nothing is an error', async () => {
    const a = await member('A')
    const item = await photo('one')
    await gallery().addTags(item.id, [a])
    const refusing = intercept(db.gateway, (operation) =>
      operation === 'remove' ? 'refuse' : undefined
    )
    await expect(saveGalleryTags(refusing, item.id, [])).rejects.toBeInstanceOf(
      GalleryTagsNotSavedError
    )
    expect(await tagged(item.id)).toEqual([a])
  })

  test('a tag that cannot be stored is an error', async () => {
    const item = await photo('one')
    // Nobody has this id: the database refuses the tag.
    await expect(
      saveGalleryTags(db.gateway, item.id, [crypto.randomUUID()])
    ).rejects.toBeInstanceOf(GalleryTagsNotSavedError)
    expect(await tagged(item.id)).toEqual([])
  })
})
