import { afterAll, beforeAll, describe, expect, test } from 'bun:test'

import type { NewRow } from '@/core'
import { PERSON_LIST_FIELDS } from '@/core/members/personColumns'

import { ConnectorError } from '../errors'
import { isIn } from '../query'
import type { Gateway, Queries } from '../types'

// What the named queries must answer, written once: local.test.ts runs it on SQLite and
// cloudFake.test.ts on the Supabase requests (answered by a stand-in for PostgREST) with
// every `bun test`, connectors/cloud/contract.test.ts on a Supabase project before a release.
//
// The scenarios own only the rows of `Family` and count nothing else, so they also pass on
// a database that already holds a family.

/** The rows the scenarios read: `open` stores them, `close` removes them. */
export interface Family {
  persons: (NewRow<'persons'> & { id: string })[]
  relationships: (NewRow<'relationships'> & {
    id: string
    created_at: string
  })[]
  photos: (NewRow<'gallery_items'> & { id: string; created_at: string })[]
  tags: NewRow<'gallery_item_persons'>[]
}

/** Stores a family through a gateway, for data sources that have a real database. */
export async function storeFamily(gateway: Gateway, family: Family) {
  await gateway.insert('persons', family.persons)
  await gateway.insert('relationships', family.relationships)
  await gateway.insert('gallery_items', family.photos)
  await gateway.insert('gallery_item_persons', family.tags)
}

/** Removes it again; links and tags go with their members and photos. */
export async function removeFamily(gateway: Gateway, family: Family) {
  const ids = (rows: { id: string }[]) => rows.map((row) => row.id)
  await gateway.remove('relationships', [isIn('id', ids(family.relationships))])
  await gateway.remove('gallery_items', [isIn('id', ids(family.photos))])
  await gateway.remove('persons', [isIn('id', ids(family.persons))])
}

const NAMES = [
  'Cha',
  'Ong',
  'Ba',
  'Con',
  'Gai',
  'Dau',
  'Re',
  'Chau1',
  'Chau2',
  'Chau3'
] as const
type Name = (typeof NAMES)[number]

function makeFamily() {
  const id = Object.fromEntries(
    NAMES.map((name) => [name, crypto.randomUUID()])
  ) as Record<Name, string>
  const female: Name[] = ['Ba', 'Gai', 'Dau']
  const persons = NAMES.map((name) => ({
    id: id[name],
    full_name: `contract ${name}`,
    gender: female.includes(name) ? ('female' as const) : ('male' as const)
  }))

  let minute = 0
  const link = (
    type: NewRow<'relationships'>['type'],
    a: Name,
    b: Name,
    note: string | null = null
  ) => ({
    id: crypto.randomUUID(),
    type,
    person_a: id[a],
    person_b: id[b],
    note,
    created_at: `2024-01-01T00:${String(minute++).padStart(2, '0')}:00.000Z`
  })
  const links = {
    parents: link('biological_child', 'Cha', 'Ong'),
    wife: link('marriage', 'Ong', 'Ba', 'first wife'),
    son: link('biological_child', 'Ong', 'Con'),
    daughter: link('adopted_child', 'Ong', 'Gai'),
    sonMarriage: link('marriage', 'Con', 'Dau'),
    // The child is `b` here: a marriage counts whichever end the member is at.
    daughterMarriage: link('marriage', 'Re', 'Gai', 'in 2020'),
    grandchild1: link('biological_child', 'Con', 'Chau1'),
    grandchild2: link('biological_child', 'Gai', 'Chau2'),
    grandchild3: link('adopted_child', 'Gai', 'Chau3')
  }

  const photo = (title: string, event_date: string | null, day: number) => ({
    id: crypto.randomUUID(),
    title,
    image_url: `${title}.jpg`,
    event_date,
    created_at: `2024-02-${String(day).padStart(2, '0')}T00:00:00.000Z`
  })
  // In the order the gallery shows them: event date, newest first; without one, last;
  // then the photo added last.
  const photos = [
    photo('newest-event-added-last', '2024-05-01', 9),
    photo('newest-event-added-first', '2024-05-01', 2),
    photo('older-event', '2020-01-01', 8),
    photo('no-event-added-last', null, 7),
    photo('no-event-added-first', null, 1)
  ]
  const tag = (index: number, name: Name) => ({
    gallery_item_id: photos[index].id,
    person_id: id[name]
  })
  const family: Family = {
    persons,
    relationships: Object.values(links),
    photos,
    // Ong is in four photos, Ba in one of them.
    tags: [
      tag(4, 'Ong'),
      tag(0, 'Ong'),
      tag(2, 'Ong'),
      tag(3, 'Ong'),
      tag(2, 'Ba')
    ]
  }
  return { id, links, photos, family }
}

export function describeQueriesContract(
  name: string,
  open: (
    family: Family
  ) => Promise<{ queries: Queries; close?: () => Promise<void> | void }>
) {
  describe(`named queries contract: ${name}`, () => {
    const { id, links, photos, family } = makeFamily()
    let queries: Queries
    let close: (() => Promise<void> | void) | undefined

    beforeAll(async () => {
      ;({ queries, close } = await open(family))
    })
    afterAll(() => close?.())

    describe('linksOfPerson', () => {
      test('every link of the member, from both ends, with the other member', async () => {
        const rows = await queries.linksOfPerson(id.Ong)
        const brief = rows.map((row) => [row.id, row.side, row.person.id])
        // Where the member is `a` first (in any order), then where they are `b`.
        expect(brief.slice(0, 3).sort()).toEqual(
          [
            [links.wife.id, 'a', id.Ba],
            [links.son.id, 'a', id.Con],
            [links.daughter.id, 'a', id.Gai]
          ].sort()
        )
        expect(brief.slice(3)).toEqual([[links.parents.id, 'b', id.Cha]])
      })

      test('a link carries its type, note and time, the member the list columns', async () => {
        const rows = await queries.linksOfPerson(id.Ong)
        const wife = rows.find((row) => row.id === links.wife.id)!
        expect(wife.type).toBe('marriage')
        expect(wife.note).toBe('first wife')
        expect(Date.parse(wife.created_at)).toBe(
          Date.parse(links.wife.created_at)
        )
        expect(wife.person).toMatchObject({
          full_name: 'contract Ba',
          gender: 'female',
          is_deceased: false,
          birth_year: null,
          avatar_url: null
        })
        expect(Object.keys(wife.person).sort()).toEqual(
          [...PERSON_LIST_FIELDS].sort()
        )
      })

      test('a member without links has none', async () => {
        expect(await queries.linksOfPerson(id.Chau3)).toHaveLength(1)
        expect(await queries.linksOfPerson(crypto.randomUUID())).toEqual([])
      })
    })

    describe('marriagesOf', () => {
      test('the marriages of the members, whichever end they are at, by id', async () => {
        const rows = await queries.marriagesOf([id.Con, id.Gai, id.Chau1])
        const expected = [links.sonMarriage, links.daughterMarriage].sort(
          (x, y) => (x.id < y.id ? -1 : 1)
        )
        expect(rows.map((row) => row.id)).toEqual(expected.map((l) => l.id))

        const daughters = rows.find(
          (row) => row.id === links.daughterMarriage.id
        )!
        expect(daughters).toMatchObject({
          type: 'marriage',
          note: 'in 2020',
          person_a: id.Re,
          person_b: id.Gai
        })
        expect(daughters.spouse_a).toMatchObject({
          id: id.Re,
          full_name: 'contract Re',
          gender: 'male'
        })
        expect(daughters.spouse_b?.id).toBe(id.Gai)
        expect(Object.keys(daughters.spouse_a!).sort()).toEqual(
          [...PERSON_LIST_FIELDS].sort()
        )
      })

      test('a marriage between two of the members is listed once', async () => {
        const rows = await queries.marriagesOf([id.Ong, id.Ba, id.Ong])
        expect(rows.map((row) => row.id)).toEqual([links.wife.id])
      })

      test('parent–child links are not marriages; no members, no marriages', async () => {
        expect(await queries.marriagesOf([id.Chau1, id.Cha])).toEqual([])
        expect(await queries.marriagesOf([])).toEqual([])
      })
    })

    describe('countChildLinks', () => {
      test('counts biological and adopted children of the parents', async () => {
        expect(await queries.countChildLinks([id.Ong])).toBe(2)
        expect(await queries.countChildLinks([id.Con, id.Gai])).toBe(3)
        expect(await queries.countChildLinks([id.Gai])).toBe(2)
      })

      test('marriages and links to a parent do not count', async () => {
        expect(await queries.countChildLinks([id.Ba, id.Chau1, id.Re])).toBe(0)
        expect(await queries.countChildLinks([])).toBe(0)
      })
    })

    describe('galleryPage', () => {
      const titles = (rows: { title: string }[]) => rows.map((r) => r.title)
      // Photos of Ong, in gallery order.
      const ofOng = [photos[0], photos[2], photos[3], photos[4]]

      test('the photos a member is tagged in, newest first, with the total', async () => {
        const page = await queries.galleryPage({
          limit: 10,
          offset: 0,
          personId: id.Ong
        })
        expect(titles(page.rows)).toEqual(titles(ofOng))
        expect(page.total).toBe(4)
        expect(page.rows[0]).toMatchObject({
          id: photos[0].id,
          image_url: photos[0].image_url,
          event_date: '2024-05-01',
          description: null
        })
        // Only the photo's own columns: no trace of the tag filter.
        expect(Object.keys(page.rows[0]).sort()).toEqual(
          [
            'created_at',
            'created_by',
            'description',
            'event_date',
            'hall_id',
            'id',
            'image_url',
            'title'
          ].sort()
        )
      })

      test('pages do not overlap and the total stays the whole count', async () => {
        const ask = (offset: number) =>
          queries.galleryPage({ limit: 3, offset, personId: id.Ong })
        const [first, second] = [await ask(0), await ask(3)]
        expect(titles(first.rows)).toEqual(titles(ofOng.slice(0, 3)))
        expect(titles(second.rows)).toEqual(titles(ofOng.slice(3)))
        expect([first.total, second.total]).toEqual([4, 4])
      })

      test('an offset past the end gives no rows and the total', async () => {
        for (const offset of [4, 30]) {
          expect(
            await queries.galleryPage({ limit: 3, offset, personId: id.Ong })
          ).toEqual({ rows: [], total: 4 })
        }
      })

      test('a member tagged nowhere has no photos', async () => {
        expect(
          await queries.galleryPage({ limit: 3, offset: 0, personId: id.Cha })
        ).toEqual({ rows: [], total: 0 })
        expect(
          await queries.galleryPage({ limit: 3, offset: 3, personId: id.Cha })
        ).toEqual({ rows: [], total: 0 })
      })

      test('without a member: every photo, in the same order', async () => {
        const page = await queries.galleryPage({ limit: 1000, offset: 0 })
        const mine = new Set(photos.map((photo) => photo.id))
        expect(titles(page.rows.filter((row) => mine.has(row.id)))).toEqual(
          titles(photos)
        )
        expect(page.total).toBeGreaterThanOrEqual(photos.length)
        expect(page.total).toBeGreaterThanOrEqual(page.rows.length)
      })
    })

    test('an id that is not a UUID is refused', async () => {
      for (const run of [
        () => queries.linksOfPerson('nobody'),
        () => queries.marriagesOf(['nobody']),
        () => queries.countChildLinks(['nobody']),
        () => queries.galleryPage({ limit: 1, offset: 0, personId: 'nobody' })
      ]) {
        const error = await run().catch((err: unknown) => err)
        expect(error).toBeInstanceOf(ConnectorError)
        expect((error as ConnectorError).code).toBe('invalid_value')
      }
    })
  })
}
