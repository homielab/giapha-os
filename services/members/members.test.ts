import { afterEach, beforeEach, describe, expect, spyOn, test } from 'bun:test'

import { ConnectorError, type GenerationUpdate } from '@/connectors'
import {
  intercept,
  openSqlite,
  type TestConnector
} from '@/connectors/testing/sqlite'
import {
  personsRepository,
  privateDetailsRepository,
  relationshipsRepository
} from '@/repositories'
import { PersonNotDeletedError } from '@/utils/writeErrors'

import { deleteMember, removeMember } from './delete'
import { findPossibleDuplicates } from './duplicates'
import {
  applyGenerationUpdates,
  shiftDescendantGenerations
} from './generations'
import { loadMemberDetail, loadMemberForEdit } from './load'
import { applyLunarRecompute, listLunarMismatches } from './lunarRecompute'
import { loadSavedRelatives } from './relatives'

let db: TestConnector
const persons = () => personsRepository(db.gateway)
const links = () => relationshipsRepository(db.gateway)

async function person(row: Record<string, unknown> = {}) {
  const created = await persons().create({
    full_name: 'Nguyễn Văn An',
    gender: 'male',
    ...row
  })
  return created!.id
}

beforeEach(async () => {
  db = await openSqlite()
})
afterEach(() => db.close())

describe('deleteMember', () => {
  test('deletes the row, then the avatar file', async () => {
    const id = await person({ avatar_url: 'a_an.jpg' })
    db.stored.set('avatars/a_an.jpg', new Blob(['x']))
    expect(await deleteMember(db, id)).toEqual({ fileRemoved: true })
    expect(await persons().get(id)).toBeNull()
    expect(db.stored.size).toBe(0)
  })

  test('a member that was not deleted throws and keeps the file', async () => {
    const id = await person({ avatar_url: 'a_an.jpg' })
    db.stored.set('avatars/a_an.jpg', new Blob(['x']))
    const gateway = intercept(db.gateway, (op) =>
      op === 'remove' ? 'refuse' : undefined
    )
    await expect(deleteMember({ ...db, gateway }, id)).rejects.toBeInstanceOf(
      PersonNotDeletedError
    )
    expect(await persons().get(id)).not.toBeNull()
    expect(db.stored.size).toBe(1)

    await persons().remove(id)
    await expect(deleteMember(db, id)).rejects.toBeInstanceOf(
      PersonNotDeletedError
    )
    expect(db.stored.size).toBe(1)
  })

  test('a file error after the row is gone is only reported', async () => {
    const id = await person({ avatar_url: 'a_an.jpg' })
    const log = spyOn(console, 'error').mockImplementation(() => {})
    const files = {
      ...db.files,
      remove: async () => {
        throw new Error('storage down')
      }
    }
    expect(await deleteMember({ ...db, files }, id)).toEqual({
      fileRemoved: false
    })
    expect(await persons().get(id)).toBeNull()
    log.mockRestore()
  })

  test('no avatar or a path outside the avatars bucket removes nothing', async () => {
    db.stored.set('avatars/keep.jpg', new Blob(['x']))
    for (const avatar_url of [null, 'https://example.com/keep.jpg']) {
      const id = await person({ avatar_url })
      expect(await deleteMember(db, id)).toEqual({ fileRemoved: true })
    }
    expect(db.stored.size).toBe(1)
  })

  test('a failed read or delete is thrown as is', async () => {
    const id = await person()
    const gateway = intercept(db.gateway, (op) =>
      op === 'remove' ? 'fail' : undefined
    )
    await expect(deleteMember({ ...db, gateway }, id)).rejects.toThrow('boom')
  })
})

describe('removeMember', () => {
  test('deletes a member nobody is linked to', async () => {
    const id = await person()
    expect(await removeMember(db, id)).toBe('deleted')
    expect(await persons().get(id)).toBeNull()
  })

  test('keeps a member with a relationship', async () => {
    const id = await person()
    const child = await person({ full_name: 'Con' })
    await links().create([
      { type: 'biological_child', person_a: id, person_b: child }
    ])
    expect(await removeMember(db, id)).toBe('has_relationships')
    expect(await persons().get(id)).not.toBeNull()
  })

  test('a delete the database refuses is reported, not thrown', async () => {
    const id = await person()
    const gateway = intercept(db.gateway, (op) =>
      op === 'remove' ? 'refuse' : undefined
    )
    expect(await removeMember({ ...db, gateway }, id)).toBe('refused')
    expect(await persons().get(id)).not.toBeNull()
  })

  test('a failed read or delete is thrown as is', async () => {
    const id = await person()
    const gateway = intercept(db.gateway, (op) =>
      op === 'remove' ? 'fail' : undefined
    )
    await expect(removeMember({ ...db, gateway }, id)).rejects.toThrow('boom')
  })
})

describe('member pages', () => {
  const details = { phone_number: '0900000000' }

  test('the detail page gets private details only when asked for', async () => {
    const id = await person()
    await privateDetailsRepository(db.gateway).save({
      person_id: id,
      ...details
    })
    const open = await loadMemberDetail(db, id, { withPrivate: false })
    expect(open).toMatchObject({ person: { id }, privateData: null })
    expect(open!.photos).toEqual({ items: [], total: 0 })
    const full = await loadMemberDetail(db, id, { withPrivate: true })
    expect(full!.privateData).toMatchObject(details)
  })

  test('the edit form gets one row, private details merged in when asked for', async () => {
    const id = await person()
    await privateDetailsRepository(db.gateway).save({
      person_id: id,
      ...details
    })
    expect(
      await loadMemberForEdit(db.gateway, id, { withPrivate: true })
    ).toMatchObject({ id, full_name: 'Nguyễn Văn An', ...details })
    expect(
      await loadMemberForEdit(db.gateway, id, { withPrivate: false })
    ).not.toHaveProperty('phone_number')
  })

  test('a member that does not exist is null', async () => {
    const id = await person()
    await persons().remove(id)
    expect(await loadMemberDetail(db, id, { withPrivate: true })).toBeNull()
    expect(
      await loadMemberForEdit(db.gateway, id, { withPrivate: true })
    ).toBeNull()
  })

  test('a failed read of the member rejects', async () => {
    const id = await person()
    const gateway = intercept(db.gateway, (_op, table) =>
      table === 'persons' ? 'fail' : undefined
    )
    await expect(
      loadMemberDetail({ ...db, gateway }, id, { withPrivate: false })
    ).rejects.toThrow('boom')
    await expect(
      loadMemberForEdit(gateway, id, { withPrivate: false })
    ).rejects.toThrow('boom')
  })
})

describe('shiftDescendantGenerations', () => {
  async function line() {
    const root = await person({ generation: 1 })
    const child = await person({ full_name: 'Con', generation: 2 })
    const grandchild = await person({ full_name: 'Cháu', generation: 3 })
    const unnumbered = await person({ full_name: 'Út' })
    await links().create([
      { type: 'biological_child', person_a: root, person_b: child },
      { type: 'adopted_child', person_a: child, person_b: grandchild },
      { type: 'biological_child', person_a: root, person_b: unnumbered }
    ])
    return { root, child, grandchild, unnumbered }
  }
  const generation = async (id: string) => (await persons().get(id))!.generation

  test('moves every numbered descendant, not the member', async () => {
    const { root, child, grandchild, unnumbered } = await line()
    expect(await shiftDescendantGenerations(db, root, 2)).toMatchObject({
      status: 'ok'
    })
    expect(await generation(root)).toBe(1)
    expect(await generation(child)).toBe(4)
    expect(await generation(grandchild)).toBe(5)
    expect(await generation(unnumbered)).toBeNull()
  })

  test('refuses a bad member or change before reading anything', async () => {
    const { root, child } = await line()
    const gateway = intercept(db.gateway, () => 'fail')
    const offline = { ...db, gateway }
    expect(await shiftDescendantGenerations(offline, 'x', 1)).toEqual({
      status: 'invalid_person'
    })
    for (const delta of [0.5, 101, -101, Number.NaN])
      expect(await shiftDescendantGenerations(offline, root, delta)).toEqual({
        status: 'invalid_delta'
      })
    expect(await shiftDescendantGenerations(offline, root, 0)).toMatchObject({
      status: 'ok'
    })
    expect(await generation(child)).toBe(2)
  })

  test('a failed read is reported with what could not be read', async () => {
    const { root } = await line()
    const log = spyOn(console, 'error').mockImplementation(() => {})
    const failing = (failed: string) => ({
      ...db,
      gateway: intercept(db.gateway, (_op, table) =>
        table === failed ? 'fail' : undefined
      )
    })
    expect(
      await shiftDescendantGenerations(failing('relationships'), root, 1)
    ).toEqual({ status: 'relationships_unread' })
    expect(
      await shiftDescendantGenerations(failing('persons'), root, 1)
    ).toEqual({ status: 'generations_unread' })
    log.mockRestore()
  })

  test('a failed write is reported and moves nobody', async () => {
    const { root, child } = await line()
    const log = spyOn(console, 'error').mockImplementation(() => {})
    const procedures = {
      ...db.procedures,
      updateGenerations: async () => {
        throw new ConnectorError('unknown', 'down')
      }
    }
    expect(
      await shiftDescendantGenerations({ ...db, procedures }, root, 1)
    ).toMatchObject({ status: 'failed', legacy: false })
    expect(await generation(child)).toBe(2)
    log.mockRestore()
  })
})

describe('private details', () => {
  test('no row is null, a failed read throws instead of looking empty', async () => {
    const id = await person()
    expect(await privateDetailsRepository(db.gateway).get(id)).toBeNull()
    const gateway = intercept(db.gateway, () => 'fail')
    await expect(privateDetailsRepository(gateway).get(id)).rejects.toThrow(
      'boom'
    )
  })
})

describe('findPossibleDuplicates', () => {
  test('matches the name without accents, case and extra spaces, in the same birth year', async () => {
    const same = await person({ full_name: 'Nguyễn Văn A', birth_year: 1950 })
    await person({ full_name: 'Nguyễn Văn A', birth_year: 1951 })
    await person({ full_name: 'Nguyễn Văn B', birth_year: 1950 })
    const found = await findPossibleDuplicates(
      db.gateway,
      '  nguyen  van a ',
      1950
    )
    expect(found.map((p) => p.id)).toEqual([same])
  })

  test('without a birth year it looks at members without one', async () => {
    const unknown = await person({ full_name: 'Trần Thị B' })
    await person({ full_name: 'Trần Thị B', birth_year: 1960 })
    const found = await findPossibleDuplicates(db.gateway, 'Tran Thi B', null)
    expect(found.map((p) => p.id)).toEqual([unknown])
  })

  test('an empty name asks nothing; a failed query throws', async () => {
    const gateway = intercept(db.gateway, () => 'fail')
    expect(await findPossibleDuplicates(gateway, '   ', 1950)).toEqual([])
    await expect(findPossibleDuplicates(gateway, 'A', 1950)).rejects.toThrow(
      'boom'
    )
  })
})

describe('loadSavedRelatives', () => {
  test('lists parents and children; adopted only when every link is', async () => {
    const me = await person()
    const dad = await person({ full_name: 'Ba', birth_year: 1950 })
    const kid = await person({ full_name: 'Út' })
    const adopted = await person({ full_name: 'Nuôi' })
    await links().create([
      { person_a: dad, person_b: me, type: 'biological_child' },
      { person_a: me, person_b: kid, type: 'biological_child' },
      { person_a: me, person_b: kid, type: 'adopted_child' },
      { person_a: me, person_b: adopted, type: 'adopted_child' },
      { person_a: me, person_b: dad, type: 'marriage' }
    ])
    const { parents, children } = await loadSavedRelatives(db.gateway, me)
    expect(parents).toMatchObject([
      { id: dad, birth_year: 1950, adopted: false }
    ])
    expect(Object.fromEntries(children.map((c) => [c.id, c.adopted]))).toEqual({
      [kid]: false,
      [adopted]: true
    })
  })

  test('a member without relatives reads no person', async () => {
    const me = await person()
    const gateway = intercept(db.gateway, (_op, table) =>
      table === 'persons' ? 'fail' : undefined
    )
    expect(await loadSavedRelatives(gateway, me)).toEqual({
      parents: [],
      children: []
    })
  })
})

describe('applyGenerationUpdates', () => {
  const withProcedure = (
    updateGenerations: (updates: readonly GenerationUpdate[]) => Promise<number>
  ) => ({
    gateway: db.gateway,
    procedures: { ...db.procedures, updateGenerations }
  })
  // A database older than the app.
  const withoutProcedure = () =>
    withProcedure(async () => {
      throw new ConnectorError('missing_procedure', 'update_generations')
    })

  test('sends every row to the procedure in one call', async () => {
    const seen: (readonly GenerationUpdate[])[] = []
    const updates = [
      { id: 'a', generation: 2 },
      { id: 'b', generation: 3 }
    ]
    const result = await applyGenerationUpdates(
      withProcedure(async (rows) => {
        seen.push(rows)
        return rows.length
      }),
      updates
    )
    expect(result).toEqual({ ok: true, count: 2, legacy: false })
    expect(seen).toEqual([updates])
  })

  test('makes no call when there is nothing to update', async () => {
    const result = await applyGenerationUpdates(
      withProcedure(async () => {
        throw new Error('called')
      }),
      []
    )
    expect(result).toEqual({ ok: true, count: 0, legacy: false })
  })

  test('reports a procedure error without falling back to row updates', async () => {
    const id = await person({ generation: 1 })
    const result = await applyGenerationUpdates(
      withProcedure(async () => {
        throw new ConnectorError('permission', 'not allowed')
      }),
      [{ id, generation: 5 }]
    )
    expect(result).toEqual({
      ok: false,
      error: 'not allowed',
      legacy: false,
      failedIds: []
    })
    expect((await persons().get(id))?.generation).toBe(1)
  })

  test('falls back to one update per member when the procedure is missing', async () => {
    const ids = await Promise.all(
      Array.from({ length: 12 }, () =>
        person({ generation: 1, birth_order: 7 })
      )
    )
    const result = await applyGenerationUpdates(
      withoutProcedure(),
      ids.map((id) => ({ id, generation: 2, is_in_law: true }))
    )
    expect(result).toEqual({ ok: true, count: 12, legacy: true })
    for (const row of await persons().list()) {
      expect(row).toMatchObject({
        generation: 2,
        is_in_law: true,
        birth_order: 7
      })
    }
  })

  test('the fallback counts a row that was not changed, or failed, as failed', async () => {
    const log = spyOn(console, 'error').mockImplementation(() => {})
    const kept = await person({ generation: 1 })
    const gone = await person()
    await persons().remove(gone)
    const missing = await applyGenerationUpdates(withoutProcedure(), [
      { id: kept, generation: 2 },
      { id: gone, generation: 2 }
    ])
    expect(missing).toEqual({
      ok: false,
      error: 'Person not updated',
      legacy: true,
      failedIds: [gone]
    })
    expect((await persons().get(kept))?.generation).toBe(2)

    const gateway = intercept(db.gateway, (op) =>
      op === 'update' ? 'fail' : undefined
    )
    const failed = await applyGenerationUpdates(
      { ...withoutProcedure(), gateway },
      [{ id: kept, generation: 3 }]
    )
    expect(failed).toMatchObject({
      ok: false,
      error: 'boom',
      failedIds: [kept]
    })
    log.mockRestore()
  })
})

describe('lunar recompute', () => {
  // 2020-01-25 is the first day of the lunar year 2020.
  const solar = { death_year: 2020, death_month: 1, death_day: 25 }
  const wrong = {
    ...solar,
    is_deceased: true,
    death_lunar_year: 2020,
    death_lunar_month: 3,
    death_lunar_day: 9
  }
  const right = {
    death_lunar_year: 2020,
    death_lunar_month: 1,
    death_lunar_day: 1
  }

  test('lists only members whose stored lunar date differs', async () => {
    const off = await person(wrong)
    await person({ ...wrong, ...right })
    await person({ ...solar, is_deceased: true })
    const rows = await listLunarMismatches(db.gateway)
    expect(rows.map((r) => r.id)).toEqual([off])
    expect(rows[0].recomputed).toMatchObject({ year: 2020, month: 1, day: 1 })
  })

  test('replaces the lunar date of the chosen members only', async () => {
    const chosen = await person(wrong)
    const other = await person(wrong)
    expect(await applyLunarRecompute(db.gateway, [chosen])).toEqual({
      updated: 1,
      failed: 0
    })
    expect(await persons().get(chosen)).toMatchObject(right)
    expect(await persons().get(other)).toMatchObject({ death_lunar_month: 3 })
    // Already correct: nothing left to do.
    expect(await applyLunarRecompute(db.gateway, [chosen])).toEqual({
      updated: 0,
      failed: 0
    })
  })

  test('a member edited between the read and the update is skipped, not overwritten', async () => {
    const id = await person(wrong)
    let edited = false
    const gateway = intercept(db.gateway, (op) => {
      if (op !== 'update' || edited) return
      edited = true
      // Someone else corrects the lunar day while the tool is running.
      void db.gateway.update('persons', { death_lunar_day: 10 }, [
        { op: 'eq', column: 'id', value: id }
      ])
    })
    // The edit is queued before the tool's update on the same connection.
    expect(await applyLunarRecompute(gateway, [id])).toEqual({
      updated: 0,
      failed: 0
    })
    expect(await persons().get(id)).toMatchObject({
      death_lunar_month: 3,
      death_lunar_day: 10
    })
  })

  test('counts a failed update and rejects on a failed load', async () => {
    const id = await person(wrong)
    const failing = intercept(db.gateway, (op) =>
      op === 'update' ? 'fail' : undefined
    )
    expect(await applyLunarRecompute(failing, [id])).toEqual({
      updated: 0,
      failed: 1
    })
    const offline = intercept(db.gateway, () => 'fail')
    await expect(applyLunarRecompute(offline, [id])).rejects.toThrow('boom')
  })
})
