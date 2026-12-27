import { afterEach, beforeEach, describe, expect, spyOn, test } from 'bun:test'

import type { FileStore } from '@/connectors'
import {
  intercept,
  openSqlite,
  type TestConnector
} from '@/connectors/testing/sqlite'
import { personsRepository, relationshipsRepository } from '@/repositories'
import { computeFamilyStats } from '@/utils/familyStats'

import {
  loadFamilyStats,
  loadFamilyTree,
  loadKinshipSources,
  loadLineageBook
} from '.'
import { saveFamilySettings } from '../settings'

let db: TestConnector
let signings: number
let files: FileStore

async function person(row: { full_name: string } & Record<string, unknown>) {
  const created = await personsRepository(db.gateway).create({
    gender: 'male',
    ...row
  })
  return created!.id
}

/** A couple with one child; two of the three have an avatar. */
async function family() {
  const father = await person({
    full_name: 'Cha',
    birth_year: 1950,
    generation: 1,
    avatar_url: 'cha.jpg'
  })
  const mother = await person({
    full_name: 'Mẹ',
    gender: 'female',
    birth_year: 1952,
    is_in_law: true
  })
  const child = await person({
    full_name: 'Con',
    birth_year: 1980,
    generation: 2,
    avatar_url: 'con.jpg'
  })
  await relationshipsRepository(db.gateway).create([
    { type: 'marriage', person_a: father, person_b: mother },
    { type: 'biological_child', person_a: father, person_b: child }
  ])
  return { father, mother, child }
}

beforeEach(async () => {
  db = await openSqlite()
  signings = 0
  files = {
    ...db.files,
    urls: (bucket, refs) => {
      signings++
      return db.files.urls(bucket, refs)
    }
  }
})
afterEach(() => db.close())

describe('loadFamilyTree', () => {
  test('everyone, every link and all avatars from one signing request', async () => {
    const { father, mother, child } = await family()
    const tree = await loadFamilyTree({ gateway: db.gateway, files })
    expect(tree.persons.map((p) => p.id)).toEqual([father, mother, child])
    expect(tree.relationships.map((r) => r.type).sort()).toEqual([
      'biological_child',
      'marriage'
    ])
    expect(signings).toBe(1)
  })

  test('a failed read rejects', async () => {
    const gateway = intercept(db.gateway, (_op, table) =>
      table === 'relationships' ? 'fail' : undefined
    )
    await expect(loadFamilyTree({ gateway, files })).rejects.toThrow()
  })
})

describe('loadFamilyStats', () => {
  test('counts the stored family', async () => {
    await family()
    const stats = await loadFamilyStats(db.gateway)
    expect(stats).toEqual(
      computeFamilyStats(
        await personsRepository(db.gateway).list(),
        await relationshipsRepository(db.gateway).list(undefined, {
          type: 'marriage'
        })
      )
    )
  })
})

describe('loadKinshipSources', () => {
  test('members, links, the family’s terms and one signing request', async () => {
    await family()
    await saveFamilySettings(db.gateway, {
      kinship_terms: { father: 'Thầy' }
    })
    const sources = await loadKinshipSources({ gateway: db.gateway, files })
    expect(sources.persons).toHaveLength(3)
    expect(sources.relationships).toHaveLength(2)
    expect(sources.settings).toMatchObject({
      status: 'ok',
      kinshipTerms: { father: 'Thầy' }
    })
    expect(signings).toBe(1)
  })

  test('settings that cannot be read do not stop the page', async () => {
    await family()
    const gateway = intercept(db.gateway, (_op, table) =>
      table === 'family_settings' ? 'fail' : undefined
    )
    const log = spyOn(console, 'error').mockImplementation(() => {})
    const sources = await loadKinshipSources({ gateway, files })
    log.mockRestore()
    expect(sources.persons).toHaveLength(3)
    expect(sources.settings.status).toBe('error')
  })
})

describe('loadLineageBook', () => {
  test('the book by generation and the introduction', async () => {
    await family()
    await saveFamilySettings(db.gateway, { introduction: 'Lời tựa' })
    const { book, introduction } = await loadLineageBook(db.gateway)
    expect(introduction).toBe('Lời tựa')
    expect(JSON.stringify(book)).toContain('Con')
  })
})
