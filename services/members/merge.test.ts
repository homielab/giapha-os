import { afterEach, beforeEach, describe, expect, test } from 'bun:test'

import { openSqlite, type TestConnector } from '@/connectors/testing/sqlite'
import {
  personsRepository,
  privateDetailsRepository,
  relationshipsRepository
} from '@/repositories'

import { loadMergePreview, mergeMembers } from '.'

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

const GONE = '99999999-9999-4999-8999-999999999999'

/** A father with one child, entered twice: once with a note, once with a phone and a photo. */
async function duplicates() {
  const persons = personsRepository(db.gateway)
  const add = async (row: Parameters<typeof persons.create>[0]) =>
    (await persons.create(row))!.id
  const father = await add({ full_name: 'Father', gender: 'male' })
  const keep = await add({ full_name: 'An', gender: 'male', note: 'kept' })
  const drop = await add({
    full_name: 'An',
    gender: 'male',
    birth_year: 1950,
    avatar_url: 'drop/photo.jpg'
  })
  const spouse = await add({ full_name: 'Spouse', gender: 'female' })
  await relationshipsRepository(db.gateway).create([
    { type: 'biological_child', person_a: father, person_b: keep },
    { type: 'biological_child', person_a: father, person_b: drop },
    { type: 'marriage', person_a: drop, person_b: spouse }
  ])
  await privateDetailsRepository(db.gateway).save({
    person_id: drop,
    phone_number: '0900'
  })
  await db.files.upload('avatars', 'drop/photo.jpg', new Blob(['x']), {
    contentType: 'image/jpeg'
  })
  return { father, keep, drop, spouse }
}

describe('merging two members', () => {
  test('the preview names who is on the other end of each link', async () => {
    const { keep, drop } = await duplicates()
    const preview = await loadMergePreview(db.gateway, keep, drop)
    expect(preview?.moved).toMatchObject([{ otherName: 'Spouse' }])
    expect(preview?.droppedDuplicates).toMatchObject([{ otherName: 'Father' }])
    expect(preview?.droppedPair).toEqual([])
  })

  test('no preview when a member is gone', async () => {
    const { keep } = await duplicates()
    expect(await loadMergePreview(db.gateway, keep, GONE)).toBeNull()
  })

  test('the merge does what the preview said and removes the unused avatar', async () => {
    const { father, keep, drop, spouse } = await duplicates()
    const preview = (await loadMergePreview(db.gateway, keep, drop))!
    const summary = await mergeMembers(db, keep, drop)
    expect(summary).toMatchObject({
      relationships_moved: preview.moved.length,
      relationships_dropped:
        preview.droppedPair.length + preview.droppedDuplicates.length
    })

    const persons = personsRepository(db.gateway)
    expect(await persons.get(drop)).toBeNull()
    // The kept member had no photo: it took over the merged member's, so the file stays.
    expect(await persons.get(keep)).toMatchObject({
      note: 'kept',
      birth_year: 1950,
      avatar_url: 'drop/photo.jpg'
    })
    expect(db.stored.has('avatars/drop/photo.jpg')).toBe(true)
    const links = await relationshipsRepository(db.gateway).list([
      'type',
      'person_a',
      'person_b'
    ])
    expect(links).toHaveLength(2)
    expect(links).toContainEqual({
      type: 'biological_child',
      person_a: father,
      person_b: keep
    })
    expect(links).toContainEqual({
      type: 'marriage',
      person_a: keep,
      person_b: spouse
    })
    expect(
      (await privateDetailsRepository(db.gateway).get(keep))?.phone_number
    ).toBe('0900')
  })

  test('an avatar the kept member does not take over is removed', async () => {
    const { keep, drop } = await duplicates()
    await personsRepository(db.gateway).update(keep, {
      avatar_url: 'keep/own.jpg'
    })
    await mergeMembers(db, keep, drop)
    expect(db.stored.has('avatars/drop/photo.jpg')).toBe(false)
  })

  test('a member that is gone fails the merge and changes nothing', async () => {
    const { keep } = await duplicates()
    expect(mergeMembers(db, keep, GONE)).rejects.toMatchObject({
      code: 'conflict'
    })
    expect(await personsRepository(db.gateway).list(['id'])).toHaveLength(4)
  })
})
