import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'

import {
  intercept,
  openSqlite,
  type TestConnector
} from '@/connectors/testing/sqlite'
import type { Person, RelationshipType } from '@/core/types'
import type { TranslationKey, TranslationValues } from '@/lib/i18n/messages'
import { personsRepository, relationshipsRepository } from '@/repositories'
import type { MemberFormFields } from '@/utils/memberFormHelpers'
import { hasGenerationChanged } from '@/utils/memberFormInit'
import { memberHref } from '@/utils/memberLinks'

import { saveBaseline } from './baseline'
import { submitMemberForm } from './submit'
import type { MemberFormSubmitContext, MemberSaveWarning } from './types'

const emptyDeath = {
  day: '',
  month: '',
  year: '',
  lunarDay: '',
  lunarMonth: '',
  lunarYear: ''
} as const
const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0x0d]

let db: TestConnector
let stored: Person
const shift = mock(async (personId: string, delta: number) => {
  void personId
  void delta
  return {} as { error?: string }
})

const persons = () => personsRepository(db.gateway)
const read = async (id: string) => (await persons().get(id)) as Person

async function person(row: { full_name: string } & Record<string, unknown>) {
  const created = await persons().create({ gender: 'male', ...row })
  return read(created!.id)
}

async function relative(
  row: { full_name: string } & Record<string, unknown>,
  as: 'parent' | 'child',
  type: RelationshipType = 'biological_child'
) {
  const other = await person(row)
  await relationshipsRepository(db.gateway).create([
    as === 'parent'
      ? { person_a: other.id, person_b: stored.id, type }
      : { person_a: stored.id, person_b: other.id, type }
  ])
  return other
}

/** Waits until the clock has moved, so the next write gets another `updated_at`. */
async function nextMillisecond() {
  const start = Date.now()
  while (Date.now() === start) await Promise.resolve()
}

function form(overrides: Partial<MemberFormSubmitContext> = {}) {
  const state = {
    error: null as string | null,
    warning: null as MemberSaveWarning | null,
    confirmation: null as string | null,
    loading: true,
    changed: false,
    pushed: [] as string[],
    created: [] as Person[],
    updated: [] as string[]
  }
  const birthYear = overrides.birthYear ?? stored.birth_year ?? ''
  const fields: MemberFormFields = {
    fullName: stored.full_name,
    gender: 'male',
    birthYear,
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
    generation: stored.generation ?? '',
    otherNames: '',
    note: '',
    burialPlace: '',
    ...overrides.fields
  }
  const ctx: MemberFormSubmitContext = {
    connector: db,
    shiftDescendantGenerations: shift,
    router: { push: (url) => state.pushed.push(url) },
    t: (key: TranslationKey, values?: TranslationValues) =>
      values ? `${key} ${JSON.stringify(values)}` : key,
    isEditing: true,
    initialData: stored,
    death: {
      currentValues: emptyDeath,
      deathYear: '',
      deathMonth: '',
      deathDay: '',
      deathLunarYear: '',
      deathLunarMonth: '',
      deathLunarDay: ''
    },
    birthYear,
    birthMonth: '',
    birthDay: '',
    isDeceased: false,
    isInLaw: false,
    birthOrder: '',
    generation: fields.generation,
    otherNames: '',
    note: '',
    avatarUrl: '',
    avatarFile: null,
    removeExistingAvatar: false,
    isAdmin: false,
    privateFields: { phoneNumber: '', occupation: '', currentResidence: '' },
    hasGenerationChanged: false,
    updateDescendantGenerations: false,
    setLoading: (value) => (state.loading = value),
    setError: (value) => (state.error = value),
    setWarning: (value) => (state.warning = value),
    setConfirmation: (value) => (state.confirmation = value),
    setChanged: (value) => (state.changed = value),
    onCreated: (created) => state.created.push(created),
    onUpdated: (updatedAt) => state.updated.push(updatedAt),
    ...overrides,
    fields
  }
  return { ctx, state }
}

const creating = (
  fullName: string,
  overrides: Partial<MemberFormSubmitContext> = {}
) =>
  form({
    isEditing: false,
    initialData: undefined,
    ...overrides,
    fields: { ...overrides.fields, fullName } as MemberFormFields
  })

const unchanged = async () =>
  expect((await read(stored.id)).updated_at).toBe(stored.updated_at)

beforeEach(async () => {
  db = await openSqlite()
  stored = await person({
    full_name: 'Nguyễn Văn An',
    birth_year: 1950,
    generation: 3
  })
  shift.mockClear()
  shift.mockImplementation(async () => ({}))
  await nextMillisecond()
})
afterEach(() => db.close())

describe('submitMemberForm', () => {
  test('navigates to the member after a clean save', async () => {
    const { ctx, state } = form({ birthYear: 1951 })
    await submitMemberForm(ctx)
    expect(state.error).toBeNull()
    expect(state.warning).toBeNull()
    expect(state.loading).toBe(false)
    expect(state.pushed).toEqual([memberHref(stored.id)])
    expect((await read(stored.id)).birth_year).toBe(1951)
  })

  test('onSuccess replaces the navigation', async () => {
    const done: string[] = []
    const { ctx, state } = form({ onSuccess: (id) => done.push(id) })
    await submitMemberForm(ctx)
    expect(done).toEqual([stored.id])
    expect(state.pushed).toEqual([])
  })

  test('a refused update shows the not-saved message and keeps the form', async () => {
    const { ctx, state } = form({
      connector: {
        ...db,
        gateway: intercept(db.gateway, (op) =>
          op === 'update' ? 'refuse' : undefined
        )
      }
    })
    await submitMemberForm(ctx)
    expect(state.error).toBe('personNotUpdated')
    expect(state.changed).toBe(false)
    expect(state.pushed).toEqual([])
    expect(state.loading).toBe(false)
  })

  test('a member someone else changed meanwhile shows the changed message and asks for a reload', async () => {
    const { ctx, state } = form({ birthYear: 1951 })
    await persons().update(stored.id, { note: 'someone else' })
    await submitMemberForm(ctx)
    expect(state.error).toBe('personChanged')
    expect(state.changed).toBe(true)
    expect(state.pushed).toEqual([])
    const now = await read(stored.id)
    expect(now.birth_year).toBe(1950)
    expect(now.note).toBe('someone else')
  })

  test('a file that is not an image shows the image type error and saves nothing', async () => {
    const { ctx, state } = form({
      avatarFile: new File(['just text'], 'photo.jpg', { type: 'image/jpeg' })
    })
    await submitMemberForm(ctx)
    expect(state.error).toBe('invalidImageType')
    expect(db.stored.size).toBe(0)
    await unchanged()
  })

  test('shows a warning and stays on the form when generations failed', async () => {
    shift.mockImplementation(async () => ({ error: 'no rights' }))
    const { ctx, state } = form({
      generation: 5,
      fields: { generation: 5 } as MemberFormFields,
      hasGenerationChanged: true,
      updateDescendantGenerations: true
    })
    await submitMemberForm(ctx)
    const now = await read(stored.id)
    expect(shift).toHaveBeenCalledWith(stored.id, 2)
    expect(state.error).toBeNull()
    expect(state.warning?.personId).toBe(stored.id)
    expect(state.warning?.message).toContain('memberSavedGenerationNotUpdated')
    expect(state.warning?.message).toContain('no rights')
    expect(state.pushed).toEqual([])
    // The form saves again from the row it just wrote.
    expect(state.updated).toEqual([now.updated_at])
    expect(now.generation).toBe(5)
  })

  test('saving again after generations failed shifts them, whatever the page shows by then', async () => {
    shift.mockImplementation(async () => ({ error: 'no rights' }))
    const changed = {
      generation: 5,
      fields: { generation: 5 } as MemberFormFields,
      updateDescendantGenerations: true
    } as const
    const first = form({ ...changed, hasGenerationChanged: true })
    await submitMemberForm(first.ctx)
    expect(first.state.warning).not.toBeNull()

    // The page was rendered again meanwhile: it now has the saved row.
    const refreshed = await read(stored.id)
    expect(hasGenerationChanged(true, refreshed, 5)).toBe(false)
    // The form still compares with the member it was opened with.
    const baseline = saveBaseline(stored, null, first.state.updated[0])
    expect(baseline?.updated_at).toBe(refreshed.updated_at)
    expect(hasGenerationChanged(true, baseline, 5)).toBe(true)

    shift.mockClear()
    shift.mockImplementation(async () => ({}))
    const again = form({
      ...changed,
      initialData: baseline,
      hasGenerationChanged: hasGenerationChanged(true, baseline, 5)
    })
    await submitMemberForm(again.ctx)
    expect(shift).toHaveBeenCalledWith(stored.id, 2)
    expect(again.state.error).toBeNull()
    expect(again.state.warning).toBeNull()
    expect(again.state.pushed).toEqual([memberHref(stored.id)])
  })

  test('a member the form created is the baseline from then on', () => {
    const created = { ...stored, id: 'new' }
    expect(saveBaseline(undefined, created, null)).toBe(created)
    expect(saveBaseline(stored, null, null)).toBe(stored)
    expect(saveBaseline(undefined, null, 'x')).toBeUndefined()
  })

  test('a name of spaces is refused before anything is read', async () => {
    const { ctx, state } = creating('   ', {
      connector: { ...db, gateway: intercept(db.gateway, () => 'fail') }
    })
    await submitMemberForm(ctx)
    expect(state.error).not.toBeNull()
    expect(state.error).not.toBe('boom')
    expect(state.loading).toBe(false)
  })
})

describe('submitMemberForm and the family of an edited member', () => {
  test('refuses a birth date before a parent without saving', async () => {
    await relative({ full_name: 'Ba', birth_year: 1930 }, 'parent')
    const { ctx, state } = form({ birthYear: 1920 })
    await submitMemberForm(ctx)
    expect(state.error).toContain('memberBornBeforeParent')
    expect(state.error).toContain('Ba')
    await unchanged()
  })

  test('refuses a birth date after a child without saving', async () => {
    await relative({ full_name: 'Con', birth_year: 1975 }, 'child')
    const { ctx, state } = form({ birthYear: 1980 })
    await submitMemberForm(ctx)
    expect(state.error).toContain('memberBornAfterChild')
    expect(state.error).toContain('Con')
    await unchanged()
  })

  test('saves a birth date between parents and children', async () => {
    await relative({ full_name: 'Ba', birth_year: 1920 }, 'parent')
    await relative({ full_name: 'Con', birth_year: 1980 }, 'child')
    const { ctx, state } = form({ birthYear: 1952 })
    await submitMemberForm(ctx)
    expect(state.error).toBeNull()
    expect((await read(stored.id)).birth_year).toBe(1952)
  })

  test('skips the family check when the birth date is unchanged', async () => {
    await relative({ full_name: 'Ba', birth_year: 1960 }, 'parent')
    const { ctx, state } = form({
      connector: {
        ...db,
        gateway: intercept(db.gateway, (op, table) =>
          op === 'select' && table === 'relationships' ? 'fail' : undefined
        )
      }
    })
    await submitMemberForm(ctx)
    expect(state.error).toBeNull()
    expect(state.pushed).toHaveLength(1)
  })

  test('a failed family lookup is shown and nothing is saved', async () => {
    const { ctx, state } = form({
      birthYear: 1951,
      connector: {
        ...db,
        gateway: intercept(db.gateway, (op, table) =>
          op === 'select' && table === 'relationships' ? 'fail' : undefined
        )
      }
    })
    await submitMemberForm(ctx)
    expect(state.error).toBe('boom')
    await unchanged()
  })

  test('a birth date after the mother died is refused', async () => {
    await relative(
      { full_name: 'Mẹ', gender: 'female', birth_year: 1900, death_year: 1940 },
      'parent'
    )
    const { ctx, state } = form({ birthYear: 1951 })
    await submitMemberForm(ctx)
    expect(state.error).toContain('memberMotherDiedBeforeBirth')
    await unchanged()
  })

  test('a father who died long before asks, then saves', async () => {
    await relative(
      { full_name: 'Ba', birth_year: 1900, death_year: 1940 },
      'parent'
    )
    const first = form({ birthYear: 1951 })
    await submitMemberForm(first.ctx)
    expect(first.state.error).toBeNull()
    expect(first.state.confirmation).toContain(
      'memberFatherDiedLongBeforeBirth'
    )
    await unchanged()

    const second = form({ birthYear: 1951, confirmed: true })
    await submitMemberForm(second.ctx)
    expect(second.state.confirmation).toBeNull()
    expect((await read(stored.id)).birth_year).toBe(1951)
  })

  test('an adopted parent is not checked', async () => {
    await relative(
      { full_name: 'Mẹ', gender: 'female', birth_year: 1900, death_year: 1940 },
      'parent',
      'adopted_child'
    )
    const { ctx, state } = form({ birthYear: 1951 })
    await submitMemberForm(ctx)
    expect(state.error).toBeNull()
    expect(state.confirmation).toBeNull()
    expect((await read(stored.id)).birth_year).toBe(1951)
  })
})

describe('submitMemberForm for a new member', () => {
  const named = async (name: string) =>
    (await persons().list()).filter((p) => p.full_name === name)

  test('a possible duplicate asks first, then creates the trimmed name', async () => {
    const first = creating(' Nguyễn Văn An ', { birthYear: 1950 })
    await submitMemberForm(first.ctx)
    expect(first.state.confirmation).toContain('memberPossibleDuplicate')
    expect(first.state.confirmation).toContain('Nguyễn Văn An (1950)')
    expect(await persons().list()).toHaveLength(1)

    const second = creating(' Nguyễn Văn An ', {
      birthYear: 1950,
      confirmed: true
    })
    await submitMemberForm(second.ctx)
    expect(second.state.error).toBeNull()
    expect(await named('Nguyễn Văn An')).toHaveLength(2)
    expect(second.state.pushed).toHaveLength(1)
  })

  test('a new member without a duplicate is created straight away', async () => {
    const { ctx, state } = creating('Trần Thị Bình', { birthYear: 1960 })
    await submitMemberForm(ctx)
    expect(state.confirmation).toBeNull()
    const [created] = await named('Trần Thị Bình')
    expect(state.pushed).toEqual([memberHref(created.id)])
  })

  test('editing a member does not look for duplicates', async () => {
    await person({ full_name: 'Nguyễn Văn An', birth_year: 1950 })
    const { ctx, state } = form()
    await submitMemberForm(ctx)
    expect(state.confirmation).toBeNull()
    expect(state.pushed).toHaveLength(1)
  })

  test('a failed upload keeps the new member, warns and switches the form to edit mode', async () => {
    const { ctx, state } = creating('Trần Thị Bình', {
      birthYear: 1960,
      avatarFile: new File([new Uint8Array(PNG)], 'photo.png', {
        type: 'image/png'
      }),
      connector: {
        gateway: db.gateway,
        files: {
          ...db.files,
          upload: async () => {
            throw new Error('bucket is full')
          }
        }
      }
    })
    await submitMemberForm(ctx)
    const [created] = await named('Trần Thị Bình')
    expect(state.error).toBeNull()
    expect(state.warning?.personId).toBe(created.id)
    expect(state.warning?.message).toContain('memberSavedPartially')
    expect(state.warning?.message).toContain('bucket is full')
    expect(state.pushed).toEqual([])
    // Saving again edits this row instead of inserting a second one.
    expect(state.created).toHaveLength(1)
    expect(state.created[0]).toMatchObject({
      id: created.id,
      updated_at: created.updated_at
    })
  })
})
