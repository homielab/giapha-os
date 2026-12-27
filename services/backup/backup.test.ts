import { afterEach, beforeEach, describe, expect, test } from 'bun:test'

import { ConnectorError, type Connector } from '@/connectors'
import {
  intercept,
  openSqlite,
  type TestConnector
} from '@/connectors/testing/sqlite'
import {
  familySettingsRepository,
  hallsRepository,
  personsRepository,
  privateDetailsRepository,
  relationshipsRepository
} from '@/repositories'
import type { BackupPayload, ImportPayload } from '@/utils/backupPayload'
import { emptyHallInput, parseHallInput } from '@/utils/hall'

import {
  appendImport,
  exportBackup,
  LegacyRestoreError,
  restoreBackup
} from '.'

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

const hall = (name: string) => {
  const parsed = parseHallInput({ ...emptyHallInput(), name })
  if ('error' in parsed) throw new Error(parsed.error.code)
  return parsed.row
}

/** A parent with private details, a child, two halls and an introduction. */
async function seed() {
  const persons = personsRepository(db.gateway)
  const parent = (await persons.create({ full_name: 'An', gender: 'male' }))!.id
  const child = (await persons.create({ full_name: 'Binh', gender: 'female' }))!
    .id
  await relationshipsRepository(db.gateway).create([
    { type: 'biological_child', person_a: parent, person_b: child }
  ])
  await privateDetailsRepository(db.gateway).save({
    person_id: parent,
    phone_number: '0900'
  })
  const halls = hallsRepository(db.gateway)
  // The family's order is not the order they were added in.
  const main = (await halls.create({ ...hall('Main hall'), sort_order: 1 }))!
  const branch = (await halls.create({
    ...hall('Branch hall'),
    sort_order: 0
  }))!
  await familySettingsRepository(db.gateway).update({ introduction: 'Hello' })
  return { parent, child, main, branch }
}

const asFile = (backup: BackupPayload) =>
  JSON.parse(JSON.stringify(backup)) as ImportPayload

/** What the tree, the halls and the settings hold, without what a restore sets anew. */
async function stored(gateway: Connector['gateway'] = db.gateway) {
  const { timestamp, ...rest } = await exportBackup(gateway)
  void timestamp
  return {
    ...rest,
    persons: rest.persons
      .map((person) => ({ ...person, created_at: '', updated_at: '' }))
      .sort((a, b) => a.id.localeCompare(b.id)),
    relationships: rest.relationships.map((link) => ({
      ...link,
      id: '',
      updated_at: ''
    }))
  }
}

// A data source that cannot run the restore as one transaction and leaves the halls and
// settings to the caller, as Supabase does; `missing`: it has no procedure at all.
const stepByStep = (missing = false, gateway = db.gateway) => ({
  gateway,
  procedures: {
    ...db.procedures,
    restoreBackup: async (
      ...args: Parameters<typeof db.procedures.restoreBackup>
    ) => {
      if (missing) throw new ConnectorError('missing_procedure', 'restore')
      const done = await db.procedures.restoreBackup(args[0])
      return { ...done, extrasRestored: false }
    },
    appendImport: async () => {
      throw new ConnectorError('missing_procedure', 'append')
    }
  }
})

describe('backup', () => {
  test('an export holds the tree, the halls and the settings', async () => {
    const { parent, child } = await seed()
    const backup = await exportBackup(db.gateway)
    expect(backup.persons.map((person) => person.id).sort()).toEqual(
      [parent, child].sort()
    )
    expect(backup.relationships).toMatchObject([
      { person_a: parent, person_b: child }
    ])
    expect(backup.person_details_private).toEqual([
      {
        person_id: parent,
        phone_number: '0900',
        occupation: null,
        current_residence: null
      }
    ])
    expect(backup.ancestral_halls?.map((row) => row.name).sort()).toEqual([
      'Branch hall',
      'Main hall'
    ])
    expect(backup.family_settings?.introduction).toBe('Hello')
  })

  test('the export of a branch keeps the halls and leaves out the other members', async () => {
    const { child } = await seed()
    const backup = await exportBackup(db.gateway, child)
    expect(backup.persons.map((person) => person.id)).toEqual([child])
    expect(backup.relationships).toEqual([])
    expect(backup.person_details_private).toEqual([])
    expect(backup.ancestral_halls).toHaveLength(2)
  })

  test('a table the database lacks is left out; an unreadable tree fails the export', async () => {
    await seed()
    const old = intercept(db.gateway, (_operation, table) =>
      ['ancestral_halls', 'family_settings', 'gallery_item_persons'].includes(
        table
      )
        ? 'fail'
        : undefined
    )
    const backup = await exportBackup(old)
    expect(backup.persons).toHaveLength(2)
    expect(backup.gallery_item_persons).toEqual([])
    expect(backup).not.toHaveProperty('ancestral_halls')
    expect(backup).not.toHaveProperty('family_settings')

    const down = intercept(db.gateway, (_operation, table) =>
      table === 'relationships' ? 'fail' : undefined
    )
    expect(exportBackup(down)).rejects.toThrow('boom')
  })

  test.each([
    ['in one transaction', () => db, false],
    ['with the halls and settings written apart', () => stepByStep(), false],
    [
      'step by step on a database without the procedure',
      () => stepByStep(true),
      true
    ]
  ])('a restore brings everything back, %s', async (_name, source, legacy) => {
    const { parent, main, branch } = await seed()
    const file = asFile(await exportBackup(db.gateway))
    const before = await stored()

    await personsRepository(db.gateway).update(parent, { full_name: 'Changed' })
    await personsRepository(db.gateway).create({
      full_name: 'Newcomer',
      gender: 'male'
    })
    const halls = hallsRepository(db.gateway)
    // Since the backup: a hall renamed and moved, one deleted, one added.
    await halls.update(main, { name: 'Renamed', sort_order: -1 })
    await halls.remove(branch)
    await halls.create(hall('Added later'))
    await familySettingsRepository(db.gateway).update({ introduction: 'Bye' })

    expect(await restoreBackup(source(), file)).toEqual({
      imported: {
        persons: 2,
        relationships: 1,
        person_details_private: 1,
        custom_events: 0
      },
      legacy,
      extrasRestored: true
    })
    expect(await stored()).toEqual(before)
    // Every hall of the backup, in the family's order.
    expect((await halls.list()).map((row) => row.name)).toEqual([
      'Branch hall',
      'Main hall'
    ])
  })

  test('a file without halls or settings leaves those alone', async () => {
    await seed()
    const file = asFile(await exportBackup(db.gateway))
    delete file.ancestral_halls
    delete file.family_settings
    await familySettingsRepository(db.gateway).update({ introduction: 'Bye' })
    for (const source of [db, stepByStep()]) {
      const done = await restoreBackup(source, file)
      expect(done.extrasRestored).toBe(true)
      const now = await exportBackup(db.gateway)
      expect(now.ancestral_halls).toHaveLength(2)
      expect(now.family_settings?.introduction).toBe('Bye')
    }
  })

  test('a failed restore changes nothing', async () => {
    const { parent } = await seed()
    const file = asFile(await exportBackup(db.gateway))
    const before = await stored()
    // The link points to a member the file does not have.
    file.relationships[0].person_b = '99999999-9999-4999-8999-999999999999'
    file.ancestral_halls = []
    expect(restoreBackup(db, file)).rejects.toBeInstanceOf(ConnectorError)
    expect(await stored()).toEqual(before)
    expect((await personsRepository(db.gateway).get(parent))?.full_name).toBe(
      'An'
    )
  })

  test('halls or settings that were not written are reported, the tree stays restored', async () => {
    await seed()
    const file = asFile(await exportBackup(db.gateway))
    for (const [operation, table] of [
      ['upsert', 'ancestral_halls'],
      ['update', 'family_settings']
    ]) {
      for (const verdict of ['fail', 'refuse'] as const) {
        const gateway = intercept(db.gateway, (op, name) =>
          op === operation && name === table ? verdict : undefined
        )
        const done = await restoreBackup(stepByStep(false, gateway), file)
        expect(done).toMatchObject({ legacy: false, extrasRestored: false })
        expect(done.imported.persons).toBe(2)
      }
    }
    // A hall that was not written: none is removed after it.
    expect((await exportBackup(db.gateway)).ancestral_halls).toHaveLength(2)
  })

  test('the step-by-step restore says where it stopped', async () => {
    await seed()
    const file = asFile(await exportBackup(db.gateway))
    const failing = (operation: string, table: string) =>
      stepByStep(
        true,
        intercept(db.gateway, (op, name) =>
          op === operation && name === table ? 'fail' : undefined
        )
      )
    const failed = async (run: Promise<unknown>) =>
      run.then(
        () => null,
        (error: unknown) => error as LegacyRestoreError
      )

    const atDelete = await failed(
      restoreBackup(failing('remove', 'relationships'), file)
    )
    expect(atDelete).toBeInstanceOf(LegacyRestoreError)
    expect(atDelete).toMatchObject({
      step: 'delete',
      table: 'relationships',
      message: 'boom'
    })
    // Stopped before any member was deleted.
    expect(await personsRepository(db.gateway).list(['id'])).toHaveLength(2)

    const atInsert = await failed(
      restoreBackup(failing('insert', 'relationships'), file)
    )
    expect(atInsert).toMatchObject({
      step: 'insert',
      table: 'relationships',
      chunk: 1
    })
  })

  test('an appended file is added under new ids', async () => {
    const { parent, child } = await seed()
    const file = asFile(await exportBackup(db.gateway))
    expect(await appendImport(db, file)).toMatchObject({
      persons: 2,
      relationships: 1
    })
    const ids = (await personsRepository(db.gateway).list(['id'])).map(
      (row) => row.id
    )
    expect(ids).toHaveLength(4)
    expect(ids).toContain(parent)
    expect(ids).toContain(child)
    // No step-by-step fallback: nothing is added on a database without the procedure.
    expect(appendImport(stepByStep(true), file)).rejects.toMatchObject({
      code: 'missing_procedure'
    })
    expect(await personsRepository(db.gateway).list(['id'])).toHaveLength(4)
  })
})
