import { afterEach, beforeEach, describe, expect, test } from 'bun:test'

import { openSqlite, type TestConnector } from '@/connectors/testing/sqlite'
import { withPrivateDetails } from '@/core/members/privateDetails'
import type { Person } from '@/core/types'
import { personsRepository, privateDetailsRepository } from '@/repositories'
import type { MemberFormFields } from '@/utils/memberFormHelpers'
import { PersonChangedError } from '@/utils/writeErrors'

import { loadMemberDetail, loadMemberForEdit } from './load'
import { saveMember } from './save'

const details = {
  phone_number: '0900000000',
  occupation: 'Giáo viên',
  current_residence: 'Hà Nội'
}

let db: TestConnector
let id: string

const persons = () => personsRepository(db.gateway)
const privateDetails = () => privateDetailsRepository(db.gateway)

/** Waits until the clock has moved, so the next write gets another `updated_at`. */
async function nextMillisecond() {
  const start = Date.now()
  while (Date.now() === start) await Promise.resolve()
}

/** Saves the member as the form does when only the note was changed. */
function saveNote(initialData: Person, note: string) {
  const fields: MemberFormFields = {
    fullName: initialData.full_name,
    gender: initialData.gender,
    birthYear: '',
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
    generation: '',
    otherNames: '',
    note,
    burialPlace: ''
  }
  return saveMember(db, {
    isEditing: true,
    initialData,
    fields,
    deathValues: {
      day: '',
      month: '',
      year: '',
      lunarDay: '',
      lunarMonth: '',
      lunarYear: ''
    },
    avatarUrl: '',
    avatarFile: null,
    removeExistingAvatar: false,
    isAdmin: true,
    privateFields: {
      phoneNumber: initialData.phone_number ?? '',
      occupation: initialData.occupation ?? '',
      currentResidence: initialData.current_residence ?? ''
    },
    hasGenerationChanged: false,
    updateDescendantGenerations: false,
    shiftDescendantGenerations: async () => ({})
  })
}

/** The edit page reads the member for the form; the detail modal merges what it shows. */
const forms = {
  'the edit page': () =>
    loadMemberForEdit(db.gateway, id, { withPrivate: true }),
  'the detail modal': async () => {
    const detail = await loadMemberDetail(db, id, { withPrivate: true })
    return detail && withPrivateDetails(detail.person, detail.privateData)
  }
}

beforeEach(async () => {
  db = await openSqlite()
  id = (await persons().create({ full_name: 'Trần Văn A', gender: 'male' }))!.id
  // The private row is written later, so its timestamps differ from the member's
  await nextMillisecond()
  await privateDetails().save({ person_id: id, ...details })
  await nextMillisecond()
})
afterEach(() => db.close())

for (const [name, open] of Object.entries(forms)) {
  describe(`a member with private details, opened from ${name}`, () => {
    test("has the private fields and the member's own timestamps", async () => {
      const own = (await persons().get(id))!
      const theirs = (await privateDetails().get(id))!
      expect(theirs.updated_at).not.toBe(own.updated_at)

      const form = await open()
      expect(form).toMatchObject(details)
      expect(form!.updated_at).toBe(own.updated_at)
      expect(form!.created_at).toBe(own.created_at)
    })

    test('saves, and keeps the private details', async () => {
      await saveNote((await open())!, 'mine')
      expect((await persons().get(id))!.note).toBe('mine')
      expect(await privateDetails().get(id)).toMatchObject(details)
    })

    test('someone else saved meanwhile: refused, nothing is written', async () => {
      const form = (await open())!
      await persons().update(id, { note: 'theirs' })
      await expect(saveNote(form, 'mine')).rejects.toBeInstanceOf(
        PersonChangedError
      )
      expect((await persons().get(id))!.note).toBe('theirs')
    })
  })
}

test('without the right to the private details they are not read', async () => {
  const form = await loadMemberForEdit(db.gateway, id, { withPrivate: false })
  expect(form).not.toHaveProperty('phone_number')
})
