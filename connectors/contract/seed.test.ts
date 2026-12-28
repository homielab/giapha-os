import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import path from 'node:path'

import type { PGlite } from '@electric-sql/pglite'
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'

import { openPostgres } from '../testing/postgres'

// docs/seed.sql, the sample family people load by hand and the demo site resets to.

const ROOT = path.join(import.meta.dir, '..', '..')
const OWN_PHOTO = '70000000-0000-0000-0000-000000000001'
const TABLES = [
  'persons',
  'relationships',
  'custom_events',
  'ancestral_halls',
  'family_settings',
  'gallery_items',
  'gallery_item_persons'
]

let db: PGlite
let seed: string

const counts = async () => {
  const found: Record<string, number> = {}
  for (const table of TABLES) {
    const { rows } = await db.query<{ n: number }>(
      `SELECT COUNT(*)::int AS n FROM public.${table}`
    )
    found[table] = rows[0].n
  }
  return found
}

beforeAll(async () => {
  db = await openPostgres()
  seed = await readFile(path.join(ROOT, 'docs', 'seed.sql'), 'utf8')
  await db.exec(seed)
}, 30_000)
afterAll(() => db.close())

describe('docs/seed.sql', () => {
  test('gives the introduction, the hall and the gallery content', async () => {
    for (const [table, count] of Object.entries(await counts()))
      expect([table, count > 0]).toEqual([table, true])
    const { rows } = await db.query<{ introduction: string }>(
      'SELECT introduction FROM public.family_settings'
    )
    expect(rows[0].introduction).not.toBe('')
  })

  test('every photo ships with the app, has a date and a tagged member', async () => {
    const { rows } = await db.query<{
      image_url: string
      dated: boolean
      tags: number
    }>(`
      SELECT image_url, event_date IS NOT NULL AS dated,
        (SELECT COUNT(*)::int FROM public.gallery_item_persons t
          WHERE t.gallery_item_id = i.id) AS tags
      FROM public.gallery_items i`)
    for (const { image_url, dated, tags } of rows) {
      expect(image_url).toMatch(/^samples\/[a-z0-9-]+\.webp$/)
      expect([
        image_url,
        existsSync(path.join(ROOT, 'public', image_url))
      ]).toEqual([image_url, true])
      expect([image_url, dated, tags > 0]).toEqual([image_url, true, true])
    }
  })

  test('running it again makes no doubles and keeps other photos', async () => {
    const before = await counts()
    await db.exec(
      `INSERT INTO public.gallery_items (id, title, image_url) VALUES ('${OWN_PHOTO}', 'Own', '1700-abc.jpg')`
    )
    await db.exec(seed)
    const { rows } = await db.query(
      `DELETE FROM public.gallery_items WHERE id = '${OWN_PHOTO}' RETURNING id`
    )
    expect(rows).toHaveLength(1)
    expect(await counts()).toEqual(before)
  })
})
