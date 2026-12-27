import { afterEach, beforeEach, describe, expect, test } from 'bun:test'

import { openSqlite, type TestConnector } from '@/connectors/testing/sqlite'
import { personsRepository, relationshipsRepository } from '@/repositories'

import { checkTreeData, scanPossibleDuplicates } from '.'

let db: TestConnector

beforeEach(async () => {
  db = await openSqlite()
})
afterEach(() => db.close())

const failing = () =>
  ({
    select: async () => {
      throw new Error('down')
    }
  }) as unknown as TestConnector['gateway']

describe('checking the tree', () => {
  test('an empty tree has no finding of any kind', async () => {
    const result = await checkTreeData(db.gateway)
    expect(result.findings).toEqual([])
    expect(Object.values(result.counts).every((count) => count === 0)).toBe(
      true
    )
  })

  test('finds a death before the birth and counts it', async () => {
    const created = await personsRepository(db.gateway).create({
      full_name: 'An',
      gender: 'male',
      birth_year: 1950,
      death_year: 1940,
      is_deceased: true
    })
    const result = await checkTreeData(db.gateway)
    expect(result.counts.deathBeforeBirth).toBe(1)
    expect(
      result.findings.find((finding) => finding.kind === 'deathBeforeBirth')
        ?.people[0].id
    ).toBe(created!.id)
  })

  test('rejects when the tree cannot be read', async () => {
    await expect(checkTreeData(failing())).rejects.toThrow('down')
  })
})

describe('scanning for duplicates', () => {
  test('groups two members entered twice under one parent', async () => {
    const persons = personsRepository(db.gateway)
    const add = async (row: Parameters<typeof persons.create>[0]) =>
      (await persons.create(row))!.id
    const father = await add({ full_name: 'Father', gender: 'male' })
    const first = await add({
      full_name: 'Nguyễn Văn An',
      gender: 'male',
      birth_year: 1950
    })
    const second = await add({
      full_name: 'Nguyễn Văn An',
      gender: 'male',
      birth_year: 1950
    })
    await relationshipsRepository(db.gateway).create([
      { type: 'biological_child', person_a: father, person_b: first },
      { type: 'biological_child', person_a: father, person_b: second }
    ])

    const result = await scanPossibleDuplicates(db.gateway)
    expect(result.remaining).toBe(0)
    expect(result.groups).toHaveLength(1)
    expect(result.groups[0].members.map((member) => member.id).sort()).toEqual(
      [first, second].sort()
    )
  })

  test('rejects when the tree cannot be read', async () => {
    await expect(scanPossibleDuplicates(failing())).rejects.toThrow('down')
  })
})
