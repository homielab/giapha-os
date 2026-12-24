import { describe, expect, test } from 'bun:test'

import {
  areValidGalleryItems,
  photosOf,
  toGalleryItemExport
} from './backupGallery'

const ID = '11111111-1111-4111-8111-111111111111'
const HALL = '22222222-2222-4222-8222-222222222222'
const row = (extra: Record<string, unknown> = {}) => ({
  id: ID,
  title: 'Reunion',
  description: null,
  image_url: 'a/reunion.jpg',
  event_date: '2020-02-03',
  hall_id: HALL,
  created_at: '2020-02-04T00:00:00.000Z',
  ...extra
})

describe('toGalleryItemExport', () => {
  test('keeps a stored row and leaves out who added it', () => {
    expect(toGalleryItemExport(row({ created_by: ID }))).toEqual(row())
  })

  test('drops a date or a hall that cannot be one, never the photo', () => {
    expect(
      toGalleryItemExport(row({ event_date: '2020-02-31', hall_id: 'x' }))
    ).toMatchObject({ id: ID, event_date: null, hall_id: null })
  })

  test('refuses a row without a usable id or file path', () => {
    for (const bad of [
      null,
      'text',
      row({ id: 'abc' }),
      row({ image_url: 7 }),
      row({ image_url: '../secret.jpg' }),
      row({ image_url: '' }),
      row({ title: 5 }),
      row({ description: {} })
    ])
      expect(toGalleryItemExport(bad)).toBeNull()
  })
})

describe('areValidGalleryItems', () => {
  test('accepts a file without the key and well-formed rows', () => {
    expect(areValidGalleryItems({})).toBe(true)
    expect(areValidGalleryItems({ gallery_items: [row()] })).toBe(true)
  })

  test('refuses a non-list, a broken row and the same id twice', () => {
    expect(areValidGalleryItems({ gallery_items: {} })).toBe(false)
    expect(areValidGalleryItems({ gallery_items: [row({ id: 1 })] })).toBe(
      false
    )
    expect(areValidGalleryItems({ gallery_items: [row(), row()] })).toBe(false)
  })
})

describe('photosOf', () => {
  test('lists each avatar and gallery file once, skipping what is no file', () => {
    expect(
      photosOf({
        persons: [
          { avatar_url: 'an.jpg' },
          { avatar_url: 'an.jpg' },
          { avatar_url: null },
          {}
        ],
        gallery_items: [row(), { id: 'broken' }]
      })
    ).toEqual([
      { bucket: 'avatars', path: 'an.jpg' },
      { bucket: 'gallery', path: 'a/reunion.jpg' }
    ])
  })
})
