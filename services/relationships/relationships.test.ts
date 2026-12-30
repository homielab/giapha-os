import { afterEach, beforeEach, describe, expect, test } from 'bun:test'

import type { BulkChildRow } from '@/components/relationship/relationshipTypes'
import { ConnectorError } from '@/connectors'
import {
  intercept,
  openSqlite,
  type TestConnector
} from '@/connectors/testing/sqlite'
import { MAX_NAME, MAX_NOTE, TextTooLongError } from '@/core/members/limits'
import type { Person } from '@/core/types'
import { personsRepository, relationshipsRepository } from '@/repositories'
import { memberSearchCache } from '@/utils/memberSearchCache'
import { RelationshipValidationError } from '@/utils/relationshipValidation'
import {
  PersonNotCreatedError,
  PersonNotUpdatedError,
  PersonOrphanedError,
  RelationshipNotDeletedError
} from '@/utils/writeErrors'

import {
  addRelationshipWithTargetSync,
  bulkCreateChildren,
  createSpouseWithMarriage,
  deleteRelationship,
  saveDivorce
} from '.'

const NOBODY = '99999999-9999-4999-8999-999999999999'

let db: TestConnector
const persons = () => personsRepository(db.gateway)
const links = () => relationshipsRepository(db.gateway)

async function person(row: Record<string, unknown> = {}) {
  const created = await persons().create({
    full_name: 'Nguyễn Văn An',
    gender: 'male',
    ...row
  })
  return (await persons().get(created!.id)) as Person
}

const child = (
  name: string,
  more: Partial<BulkChildRow> = {}
): BulkChildRow => ({
  id: name,
  name,
  gender: 'male',
  birthYear: '',
  birthOrder: '',
  isProcessing: false,
  ...more
})

beforeEach(async () => {
  db = await openSqlite()
})
afterEach(() => db.close())

describe('bulkCreateChildren', () => {
  const input = (parentId: string, children: BulkChildRow[], other = '') => ({
    children,
    parentId,
    otherParentId: other,
    parentGeneration: 3,
    parents: []
  })

  test('creates every child linked to both parents, one generation below', async () => {
    const dad = await person()
    const mom = await person({ gender: 'female' })
    const result = await bulkCreateChildren(
      db.gateway,
      input(
        dad.id,
        [child(' Cả ', { birthYear: '1980', birthOrder: '1' }), child('Hai')],
        mom.id
      )
    )
    expect(result).toEqual({ created: 2, failures: [] })
    const children = (await persons().list()).filter((p) => p.generation === 4)
    expect(children.map((p) => p.full_name).sort()).toEqual(['Cả', 'Hai'])
    expect(children.find((p) => p.full_name === 'Cả')).toMatchObject({
      birth_year: 1980,
      birth_order: 1,
      is_in_law: false
    })
    const rows = await links().list(['person_a', 'type'])
    expect(rows).toHaveLength(4)
    expect(rows.every((r) => r.type === 'biological_child')).toBe(true)
  })

  test('an unknown other parent links the first parent only', async () => {
    const dad = await person()
    await bulkCreateChildren(
      db.gateway,
      input(dad.id, [child('Cả')], 'unknown')
    )
    expect(await links().list(['person_a'])).toEqual([{ person_a: dad.id }])
  })

  test.each([
    ['a birth year with letters', { birthYear: '19a0' }],
    ['a birth year in the future', { birthYear: '9999' }],
    ['a birth order of 0', { birthOrder: '0' }]
  ])('%s is refused and nothing is saved', async (_label, bad) => {
    const dad = await person()
    await expect(
      bulkCreateChildren(
        db.gateway,
        input(dad.id, [child('Cả'), child('Hai', bad)])
      )
    ).rejects.toBeInstanceOf(RelationshipValidationError)
    expect(await persons().list()).toHaveLength(1)
  })

  test('a name over the limit is refused; exactly the limit, spaces trimmed, is saved', async () => {
    const dad = await person()
    await expect(
      bulkCreateChildren(
        db.gateway,
        input(dad.id, [child('a'.repeat(MAX_NAME + 1))])
      )
    ).rejects.toBeInstanceOf(TextTooLongError)
    expect(await persons().list()).toHaveLength(1)
    const result = await bulkCreateChildren(
      db.gateway,
      input(dad.id, [child(` ${'a'.repeat(MAX_NAME)} `)])
    )
    expect(result.created).toBe(1)
  })

  test('a failed parent link fails that child and removes the new person', async () => {
    const dad = await person()
    // The other parent does not exist: the database refuses the link.
    const result = await bulkCreateChildren(
      db.gateway,
      input(dad.id, [child('Cả')], NOBODY)
    )
    expect(result.created).toBe(0)
    expect(result.failures).toHaveLength(1)
    expect(result.failures[0]).toMatchObject({ orphaned: false })
    expect(result.failures[0].error).not.toBe('')
    expect(await persons().list()).toHaveLength(1)
    expect(await links().list()).toEqual([])
  })

  test('a child that could not be removed again is reported as orphaned', async () => {
    const dad = await person()
    for (const verdict of ['refuse', 'fail'] as const) {
      const gateway = intercept(db.gateway, (op, table) =>
        op === 'remove' && table === 'persons' ? verdict : undefined
      )
      const result = await bulkCreateChildren(
        gateway,
        input(dad.id, [child('Cả')], NOBODY)
      )
      expect(result.failures).toMatchObject([{ orphaned: true }])
    }
    expect(await persons().list()).toHaveLength(3)
  })

  test('a failed person insert fails the row without linking it; the others are saved', async () => {
    const dad = await person()
    let inserts = 0
    const gateway = intercept(db.gateway, (op, table) =>
      op === 'insert' && table === 'persons' && ++inserts === 1
        ? 'fail'
        : undefined
    )
    const result = await bulkCreateChildren(
      gateway,
      input(dad.id, [child('Cả'), child('Hai')])
    )
    expect(result.created).toBe(1)
    expect(result.failures).toMatchObject([
      { child: { name: 'Cả' }, error: 'boom', orphaned: false }
    ])
    expect(await links().list()).toHaveLength(1)
  })

  test('an insert that gives no row back is a failure, not an orphan', async () => {
    const dad = await person()
    const gateway = intercept(db.gateway, (op, table) =>
      op === 'insert' && table === 'persons' ? 'refuse' : undefined
    )
    const result = await bulkCreateChildren(
      gateway,
      input(dad.id, [child('Cả')])
    )
    expect(result.failures).toMatchObject([
      { error: 'no id returned', orphaned: false }
    ])
  })
})

describe('addRelationshipWithTargetSync', () => {
  const input = (me: Person, target: Person, more = {}) => ({
    personId: me.id,
    selectedTargetId: target.id,
    direction: 'child' as const,
    relType: 'biological_child' as const,
    note: '',
    person: me,
    ...more
  })

  test('saves the link and fills in the target generation', async () => {
    const me = await person({ generation: 4 })
    const target = await person({ full_name: 'Con' })
    const result = await addRelationshipWithTargetSync(
      db.gateway,
      input(me, target, { note: 'con cả' })
    )
    expect(result).toEqual({ targetUpdateError: null })
    expect(
      await links().list(['person_a', 'person_b', 'type', 'note'])
    ).toEqual([
      {
        person_a: me.id,
        person_b: target.id,
        type: 'biological_child',
        note: 'con cả'
      }
    ])
    expect((await persons().get(target.id))?.generation).toBe(5)
  })

  test('a parent is linked the other way round, a spouse as a marriage of the same generation', async () => {
    const me = await person({ generation: 4 })
    const dad = await person({ full_name: 'Ba' })
    const wife = await person({ full_name: 'Vợ', gender: 'female' })
    await addRelationshipWithTargetSync(
      db.gateway,
      input(me, dad, { direction: 'parent' })
    )
    await addRelationshipWithTargetSync(
      db.gateway,
      input(me, wife, { direction: 'spouse' })
    )
    const rows = await links().listByCreation(['person_a', 'person_b', 'type'])
    expect(rows).toContainEqual({
      person_a: dad.id,
      person_b: me.id,
      type: 'biological_child'
    })
    expect(rows).toContainEqual({
      person_a: me.id,
      person_b: wife.id,
      type: 'marriage'
    })
    expect((await persons().get(dad.id))?.generation).toBe(3)
    expect((await persons().get(wife.id))?.generation).toBe(4)
  })

  test('a target that already has a generation is left alone', async () => {
    const me = await person({ generation: 4 })
    const target = await person({ generation: 9 })
    await addRelationshipWithTargetSync(db.gateway, input(me, target))
    expect((await persons().get(target.id))?.generation).toBe(9)
  })

  test('a failed or refused target update is returned, not swallowed: the link is saved', async () => {
    const me = await person({ generation: 4 })
    const first = await person()
    const second = await person()
    const failing = intercept(db.gateway, (op) =>
      op === 'update' ? 'fail' : undefined
    )
    expect(
      await addRelationshipWithTargetSync(failing, input(me, first))
    ).toEqual({ targetUpdateError: 'boom' })
    const refusing = intercept(db.gateway, (op) =>
      op === 'update' ? 'refuse' : undefined
    )
    const refused = await addRelationshipWithTargetSync(
      refusing,
      input(me, second)
    )
    expect(refused.targetUpdateError).toBeInstanceOf(PersonNotUpdatedError)
    expect(await links().list()).toHaveLength(2)
  })

  test('a failed relationship insert throws and leaves the target alone', async () => {
    const me = await person({ generation: 4 })
    const target = await person()
    const gateway = intercept(db.gateway, (op) =>
      op === 'insert' ? 'fail' : undefined
    )
    await expect(
      addRelationshipWithTargetSync(gateway, input(me, target))
    ).rejects.toBeInstanceOf(ConnectorError)
    expect((await persons().get(target.id))?.generation).toBeNull()
  })

  test('a link that would make someone their own ancestor is refused', async () => {
    const top = await person({ generation: 1 })
    const middle = await person({ generation: 2 })
    const bottom = await person({ generation: 3 })
    await links().create([
      { person_a: top.id, person_b: middle.id, type: 'biological_child' },
      { person_a: middle.id, person_b: bottom.id, type: 'adopted_child' }
    ])
    await expect(
      addRelationshipWithTargetSync(db.gateway, input(bottom, top))
    ).rejects.toBeInstanceOf(RelationshipValidationError)
    expect(await links().list()).toHaveLength(2)
  })

  test('the cycle check finds the person among more than 1000 descendants of one parent', async () => {
    const top = await person({ generation: 1 })
    const created = await db.gateway.insert(
      'persons',
      Array.from({ length: 1100 }, (_, i) => ({
        full_name: `Con ${i}`,
        gender: 'male' as const
      }))
    )
    await links().create(
      created.map((row) => ({
        person_a: top.id,
        person_b: row.id,
        type: 'biological_child' as const
      }))
    )
    const last = (await persons().get(created[created.length - 1].id)) as Person
    await expect(
      addRelationshipWithTargetSync(db.gateway, input(last, top))
    ).rejects.toBeInstanceOf(RelationshipValidationError)
  })
})

describe('deleteRelationship', () => {
  test('deletes the link; a link that is gone or refused throws RelationshipNotDeletedError', async () => {
    const a = await person()
    const b = await person()
    const [{ id }] = await links().create([
      { person_a: a.id, person_b: b.id, type: 'marriage' }
    ])
    const refusing = intercept(db.gateway, (op) =>
      op === 'remove' ? 'refuse' : undefined
    )
    await expect(deleteRelationship(refusing, id)).rejects.toBeInstanceOf(
      RelationshipNotDeletedError
    )
    expect(await links().list()).toHaveLength(1)

    await deleteRelationship(db.gateway, id)
    expect(await links().list()).toEqual([])
    await expect(deleteRelationship(db.gateway, id)).rejects.toBeInstanceOf(
      RelationshipNotDeletedError
    )
  })

  test('a database error is thrown as is', async () => {
    const gateway = intercept(db.gateway, () => 'fail')
    await expect(deleteRelationship(gateway, NOBODY)).rejects.toThrow('boom')
  })
})

describe('saveDivorce', () => {
  const marriage = async () => {
    const [a, b] = [await person(), await person({ gender: 'female' })]
    const [{ id }] = await links().create([
      { type: 'marriage', person_a: a.id, person_b: b.id }
    ])
    return id
  }
  const stored = async () => (await links().list())[0]

  test('records the divorce, changes its year and takes it back', async () => {
    const id = await marriage()
    const save = (divorced: boolean, year: string) =>
      saveDivorce(db.gateway, id, { divorced, year })
    expect(await save(true, ' 1995 ')).toBe('saved')
    expect(await stored()).toMatchObject({ divorced: true, divorce_year: 1995 })
    expect(await save(true, '')).toBe('saved')
    expect(await stored()).toMatchObject({ divorced: true, divorce_year: null })
    // A year left in the field does not matter once the couple is not divorced.
    expect(await save(false, 'abc')).toBe('saved')
    expect(await stored()).toMatchObject({
      divorced: false,
      divorce_year: null
    })
  })

  test('a wrong year is refused before anything is written', async () => {
    const id = await marriage()
    const save = (year: string) =>
      saveDivorce(db.gateway, id, { divorced: true, year })
    for (const year of ['0', '-5', '19a', '1990.5'])
      expect(await save(year)).toBe('invalidYear')
    expect(await save('9000')).toBe('futureYear')
    expect(await stored()).toMatchObject({ divorced: false })
  })

  test('says when no row changed or the database is too old', async () => {
    const divorce = { divorced: true, year: '' }
    expect(await saveDivorce(db.gateway, NOBODY, divorce)).toBe('refused')
    const old = {
      ...db.gateway,
      update: () =>
        Promise.reject(new ConnectorError('missing_column', 'divorced'))
    }
    expect(await saveDivorce(old, NOBODY, divorce)).toBe('upgrade')
    const broken = intercept(db.gateway, () => 'fail')
    await expect(saveDivorce(broken, NOBODY, divorce)).rejects.toThrow('boom')
  })
})

describe('createSpouseWithMarriage', () => {
  const spouse = (me: Person, more = {}) => ({
    person: me,
    name: ' Trần Thị Bình ',
    birthYear: '1955',
    note: ' cưới 1975 ',
    ...more
  })

  test('creates the spouse of the other gender and the marriage', async () => {
    const me = await person({ generation: 4, is_in_law: false })
    const id = await createSpouseWithMarriage(db.gateway, spouse(me))
    expect(await persons().get(id)).toMatchObject({
      full_name: 'Trần Thị Bình',
      gender: 'female',
      birth_year: 1955,
      generation: 4,
      is_in_law: true
    })
    expect(
      await links().list(['person_a', 'person_b', 'type', 'note'])
    ).toEqual([
      { person_a: me.id, person_b: id, type: 'marriage', note: 'cưới 1975' }
    ])
  })

  test('an insert that gives no row back throws PersonNotCreatedError; an error is rethrown', async () => {
    const me = await person()
    const refusing = intercept(db.gateway, (op) =>
      op === 'insert' ? 'refuse' : undefined
    )
    await expect(
      createSpouseWithMarriage(refusing, spouse(me))
    ).rejects.toBeInstanceOf(PersonNotCreatedError)
    const failing = intercept(db.gateway, (op) =>
      op === 'insert' ? 'fail' : undefined
    )
    await expect(createSpouseWithMarriage(failing, spouse(me))).rejects.toThrow(
      'boom'
    )
    expect(await persons().list()).toHaveLength(1)
  })

  test('a failed marriage removes the new person and rethrows', async () => {
    const me = await person()
    const gateway = intercept(db.gateway, (op, table) =>
      op === 'insert' && table === 'relationships' ? 'fail' : undefined
    )
    await expect(createSpouseWithMarriage(gateway, spouse(me))).rejects.toThrow(
      'boom'
    )
    expect(await persons().list()).toHaveLength(1)
  })

  test('a spouse that could not be removed again is PersonOrphanedError', async () => {
    const me = await person()
    const gateway = intercept(db.gateway, (op, table) => {
      if (op === 'insert' && table === 'relationships') return 'fail'
      if (op === 'remove') return 'refuse'
    })
    const error = await createSpouseWithMarriage(gateway, spouse(me)).catch(
      (e: unknown) => e
    )
    expect(error).toBeInstanceOf(PersonOrphanedError)
    const all = await persons().list(['id'])
    expect(all).toHaveLength(2)
    expect(all.map((p) => p.id)).toContain(
      (error as PersonOrphanedError).personId
    )
    expect((error as PersonOrphanedError).reason).toBe('boom')
  })

  test.each([
    [
      'a name over the limit',
      { name: 'a'.repeat(MAX_NAME + 1) },
      TextTooLongError
    ],
    [
      'a note over the limit',
      { note: 'a'.repeat(MAX_NOTE + 1) },
      TextTooLongError
    ],
    [
      'a birth year in the future',
      { birthYear: '9999' },
      RelationshipValidationError
    ]
  ])('%s is refused and nothing is saved', async (_label, bad, error) => {
    const me = await person()
    await expect(
      createSpouseWithMarriage(db.gateway, spouse(me, bad))
    ).rejects.toBeInstanceOf(error)
    expect(await persons().list()).toHaveLength(1)
  })
})

describe('member search cache', () => {
  test('adding a spouse or children clears it', async () => {
    const me = await person({ generation: 1 })
    for (const add of [
      () =>
        createSpouseWithMarriage(db.gateway, {
          person: me,
          name: 'B',
          birthYear: '',
          note: ''
        }),
      () =>
        bulkCreateChildren(db.gateway, {
          children: [child('Cả')],
          parentId: me.id,
          otherParentId: '',
          parentGeneration: 1,
          parents: []
        })
    ]) {
      memberSearchCache.set([])
      await add()
      expect(memberSearchCache.get()).toBeNull()
    }
  })
})
