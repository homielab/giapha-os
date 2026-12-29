import {
  afterEach,
  beforeEach,
  describe,
  expect,
  mock,
  setSystemTime,
  test
} from 'bun:test'

import {
  intercept,
  openSqlite,
  type TestConnector
} from '@/connectors/testing/sqlite'
import type { Person } from '@/core/types'
import { personsRepository, privateDetailsRepository } from '@/repositories'
import type { MemberFormFields } from '@/utils/memberFormHelpers'
import { PersonChangedError, PersonNotUpdatedError } from '@/utils/writeErrors'

import { InvalidAvatarError, LaterStepError } from './errors'
import { saveMember, type SaveMemberOptions } from './save'

const fields: MemberFormFields = {
  fullName: 'Nguyễn Văn An',
  gender: 'male',
  birthYear: 1950,
  birthMonth: '',
  birthDay: '',
  deathYear: '',
  deathMonth: '',
  deathDay: '',
  deathLunarYear: '',
  deathLunarMonth: '',
  deathLunarDay: '',
  isDeceased: false,
  isInLaw: false,
  birthOrder: '',
  generation: 4,
  otherNames: '',
  note: '',
  burialPlace: ''
}
const emptyDeath = {
  day: '',
  month: '',
  year: '',
  lunarDay: '',
  lunarMonth: '',
  lunarYear: ''
} as const
const emptyPrivate = { phoneNumber: '', occupation: '', currentResidence: '' }
const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0x0d]
const png = (name = 'photo.png', type = 'image/png') =>
  new File([new Uint8Array(PNG)], name, { type })

let db: TestConnector
let stored: Person
const shift = mock(async (personId: string, delta: number) => {
  void personId
  void delta
  return {} as { error?: string }
})

const persons = () => personsRepository(db.gateway)
const read = async (id: string) => (await persons().get(id)) as Person

function editing(
  overrides: Partial<SaveMemberOptions> = {}
): SaveMemberOptions {
  return {
    isEditing: true,
    initialData: stored,
    fields,
    deathValues: emptyDeath,
    avatarUrl: '',
    avatarFile: null,
    removeExistingAvatar: false,
    isAdmin: false,
    privateFields: emptyPrivate,
    hasGenerationChanged: false,
    updateDescendantGenerations: false,
    shiftDescendantGenerations: shift,
    ...overrides
  }
}
const creating = (overrides: Partial<SaveMemberOptions> = {}) =>
  editing({ isEditing: false, initialData: undefined, ...overrides })

beforeEach(async () => {
  db = await openSqlite()
  const row = await persons().create({
    full_name: 'Nguyễn Văn An',
    gender: 'male',
    generation: 3
  })
  stored = await read(row!.id)
  shift.mockClear()
  shift.mockImplementation(async () => ({}))
})
afterEach(() => db.close())

describe('saveMember on an existing member', () => {
  test('saves the fields and reports the new updated_at', async () => {
    const result = await saveMember(db, editing())
    const now = await read(stored.id)
    expect(now.birth_year).toBe(1950)
    expect(now.generation).toBe(4)
    expect(result.personId).toBe(stored.id)
    expect(result.savedUpdatedAt).toBe(now.updated_at)
    expect(result.savedUpdatedAt).not.toBe(stored.updated_at)
    expect(result.createdPerson).toBeUndefined()
  })

  test('someone else saved meanwhile: PersonChangedError and nothing is written', async () => {
    await persons().update(stored.id, { note: 'theirs' })
    await expect(
      saveMember(db, editing({ isAdmin: true }))
    ).rejects.toBeInstanceOf(PersonChangedError)
    const now = await read(stored.id)
    expect(now.note).toBe('theirs')
    expect(now.birth_year).toBeNull()
    expect(shift).not.toHaveBeenCalled()
  })

  test('saving again with the updated_at of the first save succeeds, with the stale one it conflicts', async () => {
    const first = await saveMember(db, editing())
    await expect(saveMember(db, editing())).rejects.toBeInstanceOf(
      PersonChangedError
    )
    const again = await saveMember(
      db,
      editing({
        initialData: { ...stored, updated_at: first.savedUpdatedAt! },
        fields: { ...fields, note: 'second' }
      })
    )
    expect(again.savedUpdatedAt).toBeDefined()
    expect((await read(stored.id)).note).toBe('second')
  })

  test('a member that is gone is PersonNotUpdatedError', async () => {
    await persons().remove(stored.id)
    await expect(saveMember(db, editing())).rejects.toBeInstanceOf(
      PersonNotUpdatedError
    )
  })

  test('an update refused on an unchanged row is PersonNotUpdatedError', async () => {
    const gateway = intercept(db.gateway, (op) =>
      op === 'update' ? 'refuse' : undefined
    )
    await expect(
      saveMember({ ...db, gateway }, editing())
    ).rejects.toBeInstanceOf(PersonNotUpdatedError)
  })

  test('a failed update or a failed re-read is thrown as is', async () => {
    const failing = intercept(db.gateway, (op) =>
      op === 'update' ? 'fail' : undefined
    )
    await expect(
      saveMember({ ...db, gateway: failing }, editing())
    ).rejects.toThrow('boom')
    const unreadable = intercept(db.gateway, (op) =>
      op === 'update' ? 'refuse' : op === 'select' ? 'fail' : undefined
    )
    await expect(
      saveMember({ ...db, gateway: unreadable }, editing())
    ).rejects.toThrow('boom')
    expect(shift).not.toHaveBeenCalled()
  })
})

describe('saveMember private details', () => {
  const details = () => privateDetailsRepository(db.gateway)
  const filled = { ...emptyPrivate, phoneNumber: ' 0901 ' }

  test('stores trimmed details, replaces them, and deletes them when emptied', async () => {
    await saveMember(db, editing({ isAdmin: true, privateFields: filled }))
    expect((await details().get(stored.id))?.phone_number).toBe('0901')

    const next = (await read(stored.id)).updated_at
    await saveMember(
      db,
      editing({
        initialData: { ...stored, updated_at: next },
        isAdmin: true,
        privateFields: { ...emptyPrivate, occupation: 'Giáo viên' }
      })
    )
    expect(await details().get(stored.id)).toMatchObject({
      phone_number: null,
      occupation: 'Giáo viên'
    })

    await saveMember(
      db,
      editing({
        initialData: await read(stored.id),
        isAdmin: true,
        privateFields: emptyPrivate
      })
    )
    expect(await details().get(stored.id)).toBeNull()
  })

  test('details that could not be read, or a user who is not an admin, leave them alone', async () => {
    await details().save({ person_id: stored.id, phone_number: '0901' })
    await saveMember(db, editing({ isAdmin: true, privateLoaded: false }))
    await saveMember(db, editing({ initialData: await read(stored.id) }))
    expect((await details().get(stored.id))?.phone_number).toBe('0901')
  })

  test('a failed step after the update throws LaterStepError with the new updated_at', async () => {
    const gateway = intercept(db.gateway, (op, table) =>
      table === 'person_details_private' ? 'fail' : undefined
    )
    const error = await saveMember(
      { ...db, gateway },
      editing({ isAdmin: true, privateFields: filled })
    ).catch((e: unknown) => e)
    expect(error).toBeInstanceOf(LaterStepError)
    expect((error as LaterStepError).savedUpdatedAt).toBe(
      (await read(stored.id)).updated_at
    )
  })
})

describe('saveMember within one millisecond', () => {
  beforeEach(() => {
    setSystemTime(new Date(stored.updated_at))
  })
  afterEach(() => {
    setSystemTime()
  })

  test('a photo, then a failed step: saving again is not refused, someone else’s change is', async () => {
    const gateway = intercept(db.gateway, (op, table) =>
      table === 'person_details_private' ? 'fail' : undefined
    )
    const error = await saveMember(
      { ...db, gateway },
      editing({
        avatarFile: png(),
        isAdmin: true,
        privateFields: { ...emptyPrivate, phoneNumber: '0901' }
      })
    ).catch((e: unknown) => e)
    expect(error).toBeInstanceOf(LaterStepError)
    const { savedUpdatedAt } = error as LaterStepError
    const row = await read(stored.id)
    expect(row.avatar_url).toBeTruthy()
    expect(savedUpdatedAt).toBe(row.updated_at)

    const again = await saveMember(
      db,
      editing({
        initialData: { ...row, updated_at: savedUpdatedAt! },
        fields: { ...fields, note: 'second' }
      })
    )
    expect((await read(stored.id)).note).toBe('second')

    await persons().update(stored.id, { note: 'theirs' })
    await expect(
      saveMember(
        db,
        editing({ initialData: { ...row, updated_at: again.savedUpdatedAt! } })
      )
    ).rejects.toBeInstanceOf(PersonChangedError)
  })
})

describe('saveMember descendant generations', () => {
  const changed = {
    hasGenerationChanged: true,
    updateDescendantGenerations: true
  }

  test('shifts descendants by the change, only when asked', async () => {
    await saveMember(db, editing(changed))
    expect(shift).toHaveBeenCalledWith(stored.id, 1)
    shift.mockClear()
    await saveMember(
      db,
      editing({
        initialData: await read(stored.id),
        hasGenerationChanged: true
      })
    )
    expect(shift).not.toHaveBeenCalled()
  })

  test('a failed or thrown shift is returned, not swallowed: the member is saved', async () => {
    shift.mockImplementation(async () => ({ error: 'no access' }))
    const failed = await saveMember(db, editing(changed))
    expect(failed.generationUpdateError).toBe('no access')
    expect((await read(stored.id)).generation).toBe(4)

    shift.mockImplementation(async () => {
      throw new Error('network')
    })
    const thrown = await saveMember(
      db,
      editing({
        ...changed,
        initialData: await read(stored.id),
        fields: { ...fields, generation: 6 }
      })
    )
    expect(thrown.generationUpdateError).toBe('network')
  })
})

describe('saveMember avatar', () => {
  test('stores the file under the extension of its real type and links it', async () => {
    const result = await saveMember(
      db,
      editing({ avatarFile: png('photo.jpg', 'image/jpeg') })
    )
    const path = `${stored.id}_nguyen-van-an.png`
    expect(db.stored.has(`avatars/${path}`)).toBe(true)
    const now = await read(stored.id)
    expect(now.avatar_url).toBe(path)
    expect(result.savedUpdatedAt).toBe(now.updated_at)
  })

  test('a text file renamed to .jpg is rejected before anything is saved', async () => {
    await expect(
      saveMember(
        db,
        editing({
          avatarFile: new File(['not a photo'], 'photo.jpg', {
            type: 'image/jpeg'
          })
        })
      )
    ).rejects.toBeInstanceOf(InvalidAvatarError)
    expect((await read(stored.id)).updated_at).toBe(stored.updated_at)
    expect(db.stored.size).toBe(0)
  })

  test('a refused avatar link on an edit throws: the row update already went through', async () => {
    let updates = 0
    const gateway = intercept(db.gateway, (op) =>
      op === 'update' && ++updates === 2 ? 'refuse' : undefined
    )
    const error = await saveMember(
      { ...db, gateway },
      editing({ avatarFile: png() })
    ).catch((e: unknown) => e)
    expect(error).toBeInstanceOf(LaterStepError)
    expect((error as LaterStepError).original).toBeInstanceOf(
      PersonNotUpdatedError
    )
  })

  test('removes the replaced photo, but never the file just stored', async () => {
    const old = `${stored.id}_old.jpg`
    const same = `${stored.id}_nguyen-van-an.png`
    db.stored.set(`avatars/${old}`, new Blob(['x']))
    await saveMember(
      db,
      editing({
        initialData: { ...stored, avatar_url: old },
        avatarFile: png(),
        removeExistingAvatar: true
      })
    )
    expect([...db.stored.keys()]).toEqual([`avatars/${same}`])

    await saveMember(
      db,
      editing({
        initialData: await read(stored.id),
        avatarFile: png(),
        removeExistingAvatar: true
      })
    )
    expect([...db.stored.keys()]).toEqual([`avatars/${same}`])
  })
})

describe('saveMember for a new member', () => {
  test('creates the member and returns the stored row', async () => {
    const result = await saveMember(db, creating())
    expect(result.warnings).toEqual([])
    const now = await read(result.personId!)
    expect(now.full_name).toBe('Nguyễn Văn An')
    expect(result.createdPerson).toMatchObject({
      id: now.id,
      full_name: now.full_name,
      generation: 4,
      created_at: now.created_at,
      updated_at: now.updated_at
    })
  })

  test('a failed insert throws and nothing else runs', async () => {
    const gateway = intercept(db.gateway, (op) =>
      op === 'insert' ? 'fail' : undefined
    )
    await expect(
      saveMember({ ...db, gateway }, creating({ avatarFile: png() }))
    ).rejects.toThrow('boom')
    expect(db.stored.size).toBe(0)
  })

  test('a failed upload or private save returns the person with a warning', async () => {
    const files = {
      ...db.files,
      upload: async () => {
        throw new Error('too large')
      }
    }
    const upload = await saveMember(
      { ...db, files },
      creating({ avatarFile: png() })
    )
    expect(upload.warnings).toEqual(['too large'])
    expect(await read(upload.personId!)).toMatchObject({ avatar_url: null })

    const gateway = intercept(db.gateway, (op, table) =>
      table === 'person_details_private' ? 'fail' : undefined
    )
    const details = await saveMember(
      { ...db, gateway },
      creating({
        isAdmin: true,
        privateFields: { ...emptyPrivate, phoneNumber: '0901' }
      })
    )
    expect(details.warnings).toEqual(['boom'])
    expect(details.createdPerson?.id).toBe(details.personId!)
  })

  test('the row returned after an avatar carries the updated_at of the avatar link', async () => {
    const result = await saveMember(db, creating({ avatarFile: png() }))
    const now = await read(result.personId!)
    expect(now.avatar_url).toBe(`${now.id}_nguyen-van-an.png`)
    expect(result.createdPerson?.updated_at).toBe(now.updated_at)
  })
})
