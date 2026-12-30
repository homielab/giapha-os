import { afterEach, beforeEach, describe, expect, test } from 'bun:test'

import { ConnectorError, type FileStore } from '@/connectors'
import { openSqlite, type TestConnector } from '@/connectors/testing/sqlite'
import type { NewRow } from '@/core'
import { NO_SIGNED_AVATAR_URLS } from '@/core/members/avatar'
import type { TranslationKey, TranslationValues } from '@/lib/i18n/messages'
import { relationshipsRepository } from '@/repositories'

import { loadRelationshipData, signRelationshipAvatars } from '.'

let db: TestConnector
const t = (key: TranslationKey, values?: TranslationValues) =>
  `${key}:${values?.name ?? ''}`

async function person(
  full_name: string,
  gender: 'male' | 'female' | 'other' = 'male',
  extra: Partial<NewRow<'persons'>> = {}
) {
  const [{ id }] = await db.gateway.insert('persons', [
    { full_name, gender, ...extra }
  ])
  return id
}

let minute = 0
async function link(
  type: NewRow<'relationships'>['type'],
  person_a: string,
  person_b: string,
  note: string | null = null
) {
  const [{ id }] = await db.gateway.insert('relationships', [
    {
      type,
      person_a,
      person_b,
      note,
      created_at: new Date(Date.UTC(2024, 0, 1, 0, minute++)).toISOString()
    }
  ])
  return id
}

beforeEach(async () => {
  db = await openSqlite()
})
afterEach(() => db.close())

describe('loadRelationshipData', () => {
  test('parents, spouses and children, each with the other member', async () => {
    const [me, father, wife, son, adopted] = [
      await person('Tôi'),
      await person('Cha'),
      await person('Vợ', 'female'),
      await person('Con'),
      await person('Con nuôi', 'female')
    ]
    await link('biological_child', father, me)
    const marriage = await link('marriage', wife, me, 'cưới 1990')
    await link('biological_child', me, son)
    await link('adopted_child', me, adopted)

    const { relationships } = await loadRelationshipData(db.queries, me, t)
    expect(
      relationships.map((r) => [r.direction, r.type, r.targetPerson.full_name])
    ).toEqual([
      ['child', 'biological_child', 'Con'],
      ['child', 'adopted_child', 'Con nuôi'],
      ['parent', 'biological_child', 'Cha'],
      ['spouse', 'marriage', 'Vợ']
    ])
    const spouse = relationships.find((r) => r.id === marriage)!
    expect(spouse.note).toBe('cưới 1990')
    expect(Date.parse(spouse.createdAt!)).toBe(Date.UTC(2024, 0, 1, 0, 1))
    expect(spouse.targetPerson.gender).toBe('female')
  })

  test('a divorce comes with the spouse and with the child’s spouse', async () => {
    const [me, wife, son, daughterInLaw] = [
      await person('Tôi'),
      await person('Vợ', 'female'),
      await person('Con'),
      await person('Dâu', 'female')
    ]
    const own = await link('marriage', me, wife)
    await link('biological_child', me, son)
    const sons = await link('marriage', son, daughterInLaw)
    const repo = relationshipsRepository(db.gateway)
    await repo.setDivorce(own, { divorced: true, divorce_year: 1995 })
    await repo.setDivorce(sons, { divorced: true, divorce_year: null })

    const { relationships } = await loadRelationshipData(db.queries, me, t)
    const divorceOf = (direction: string) => {
      const r = relationships.find((x) => x.direction === direction)!
      return [r.divorced, r.divorceYear]
    }
    expect(divorceOf('spouse')).toEqual([true, 1995])
    expect(divorceOf('child_in_law')).toEqual([true, null])
    expect(divorceOf('child')[0]).toBe(false)
  })

  test('the children’s spouses are in-laws, named after the child', async () => {
    const me = await person('Tôi')
    const [son, daughter, other] = [
      await person('Trai'),
      await person('Gái', 'female'),
      await person('Út', 'other')
    ]
    const [wife, husband, partner] = [
      await person('Dâu', 'female'),
      await person('Rể'),
      await person('Bạn đời', 'other')
    ]
    for (const child of [son, daughter, other]) {
      await link('biological_child', me, child)
    }
    const sons = await link('marriage', son, wife)
    await link('marriage', husband, daughter, 'ở xa')
    await link('marriage', other, partner)

    const { relationships, stats } = await loadRelationshipData(
      db.queries,
      me,
      t
    )
    const inLaws = relationships.filter((r) => r.direction === 'child_in_law')
    expect(
      inLaws.map((r) => [r.targetPerson.full_name, r.note]).sort()
    ).toEqual([
      ['Bạn đời', 'spouseOf:Út'],
      ['Dâu', 'daughterInLawOf:Trai'],
      ['Rể', 'sonInLawOf:Gái - ở xa']
    ])
    expect(inLaws.find((r) => r.targetPerson.id === wife)?.id).toBe(
      `${sons}_inlaw`
    )
    expect(stats).toMatchObject({ sonInLaw: 1, daughterInLaw: 1 })
  })

  test('a marriage between two children is listed from both sides', async () => {
    const me = await person('Tôi')
    const [a, b] = [await person('A'), await person('B', 'female')]
    await link('adopted_child', me, a)
    await link('adopted_child', me, b)
    await link('marriage', a, b)
    const { relationships } = await loadRelationshipData(db.queries, me, t)
    // One marriage row gives one in-law entry.
    expect(
      relationships.filter((r) => r.direction === 'child_in_law')
    ).toHaveLength(1)
  })

  test('the counts: biological children by gender, grandchildren by line', async () => {
    const me = await person('Tôi')
    const [son, daughter, adopted] = [
      await person('Trai'),
      await person('Gái', 'female'),
      await person('Nuôi')
    ]
    await link('biological_child', me, son)
    await link('biological_child', me, daughter)
    await link('adopted_child', me, adopted)
    for (const [parent, count] of [
      [son, 2],
      [daughter, 3],
      [adopted, 1]
    ] as const) {
      for (let i = 0; i < count; i++) {
        await link(
          i ? 'biological_child' : 'adopted_child',
          parent,
          await person('Cháu')
        )
      }
    }

    const { stats } = await loadRelationshipData(db.queries, me, t)
    expect(stats).toEqual({
      biologicalChildren: 2,
      maleBiologicalChildren: 1,
      femaleBiologicalChildren: 1,
      // Through every son, adopted ones too; through every daughter.
      paternalGrandchildren: 3,
      maternalGrandchildren: 3,
      sonInLaw: 0,
      daughterInLaw: 0
    })
  })

  test('a member without links: nothing, all counts zero', async () => {
    const { relationships, stats } = await loadRelationshipData(
      db.queries,
      await person('Một mình'),
      t
    )
    expect(relationships).toEqual([])
    expect(Object.values(stats).every((n) => n === 0)).toBe(true)
  })

  test('a failure of any query is thrown', async () => {
    const me = await person('Tôi')
    await link('biological_child', me, await person('Con'))
    const fail = async () => {
      throw new ConnectorError('unknown', 'boom')
    }
    for (const name of [
      'linksOfPerson',
      'marriagesOf',
      'countChildLinks'
    ] as const) {
      await expect(
        loadRelationshipData({ ...db.queries, [name]: fail }, me, t)
      ).rejects.toBeInstanceOf(ConnectorError)
    }
  })
})

describe('signRelationshipAvatars', () => {
  test('asks once for the avatars of every relative', async () => {
    const me = await person('Tôi')
    await link(
      'biological_child',
      me,
      await person('Con', 'male', { avatar_url: 'c_on.jpg' })
    )
    await link('marriage', me, await person('Vợ', 'female'))
    const { relationships } = await loadRelationshipData(db.queries, me, t)
    expect(await signRelationshipAvatars(db.files, relationships)).toEqual({
      urls: { 'c_on.jpg': 'memory://files/avatars/c_on.jpg' },
      expiresAt: Infinity
    })
  })

  test('never throws', async () => {
    const me = await person('Tôi')
    await link(
      'marriage',
      me,
      await person('Vợ', 'female', { avatar_url: 'v.jpg' })
    )
    const { relationships } = await loadRelationshipData(db.queries, me, t)
    const files: FileStore = {
      ...db.files,
      urls: async () => {
        throw new ConnectorError('unknown', 'storage down')
      }
    }
    const original = console.error
    console.error = () => {}
    try {
      expect(await signRelationshipAvatars(files, relationships)).toBe(
        NO_SIGNED_AVATAR_URLS
      )
    } finally {
      console.error = original
    }
  })
})
