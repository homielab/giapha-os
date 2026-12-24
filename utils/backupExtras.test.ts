import { describe, expect, test } from 'bun:test'

import {
  areValidExtras,
  loadBackupExtras,
  MAX_HALLS,
  restoreBackupExtras,
  toHallExport
} from '@/utils/backupExtras'
import { emptyHallInput, parseHallInput } from '@/utils/hall'

import {
  fakeSupabase,
  type FakeCall,
  type FakeResult
} from './testing/fakeSupabase'

const H1 = '55555555-5555-4555-8555-555555555555'
const H2 = '66666666-6666-4666-8666-666666666666'

function hallRow(id: string, name = 'Nhà thờ họ Vạn') {
  const parsed = parseHallInput({ ...emptyHallInput(), name })
  if ('error' in parsed) throw new Error(parsed.error.code)
  return {
    id,
    ...parsed.row,
    sort_order: 0,
    created_at: '2026-12-24T00:00:00Z'
  }
}

function client(respond: (call: FakeCall) => FakeResult) {
  const fake = fakeSupabase(respond)
  return { supabase: fake.client, calls: fake.calls }
}

describe('halls and settings in backups', () => {
  test('an export row keeps the hall and drops what the app does not write', () => {
    const exported = toHallExport(hallRow(H1))
    expect(exported).toMatchObject({
      id: H1,
      name: 'Nhà thờ họ Vạn',
      sort_order: 0
    })
    expect(exported).not.toHaveProperty('created_at')
    expect(toHallExport({ ...hallRow(H1), id: 'x' })).toBeNull()
    expect(toHallExport({ ...hallRow(H1), name: '' })).toBeNull()
    expect(toHallExport(null)).toBeNull()
  })

  test('validates the shape of an import file', () => {
    expect(areValidExtras({})).toBe(true)
    expect(
      areValidExtras({
        ancestral_halls: [hallRow(H1), hallRow(H2)],
        family_settings: { introduction: 'Lời giới thiệu', kinship_terms: {} }
      })
    ).toBe(true)
    expect(areValidExtras({ ancestral_halls: 'x' })).toBe(false)
    expect(
      areValidExtras({ ancestral_halls: [hallRow(H1), hallRow(H1)] })
    ).toBe(false)
    expect(areValidExtras({ ancestral_halls: [{ id: H1 }] })).toBe(false)
    expect(
      areValidExtras({
        ancestral_halls: Array.from({ length: MAX_HALLS + 1 }, () =>
          hallRow(H1)
        )
      })
    ).toBe(false)
    expect(areValidExtras({ family_settings: [] })).toBe(false)
    expect(areValidExtras({ family_settings: { introduction: 5 } })).toBe(false)
  })

  test('export leaves out a table the database does not have', async () => {
    const { supabase } = client((call) =>
      call.table === 'ancestral_halls'
        ? { error: { message: 'no table', code: '42P01' } }
        : { data: { introduction: 'Xin chào', kinship_terms: {} } }
    )
    const extras = await loadBackupExtras(supabase)
    expect(extras).not.toHaveProperty('ancestral_halls')
    expect(extras.family_settings?.introduction).toBe('Xin chào')
  })

  test('export carries every hall', async () => {
    const { supabase } = client((call) =>
      call.table === 'ancestral_halls'
        ? { data: [hallRow(H1), hallRow(H2, 'Nhà thờ chi hai')] }
        : { data: null }
    )
    const extras = await loadBackupExtras(supabase)
    expect(extras.ancestral_halls?.map((hall) => hall.id)).toEqual([H1, H2])
    expect(extras).not.toHaveProperty('family_settings')
  })

  test('a file without the keys changes nothing', async () => {
    const { supabase, calls } = client(() => ({ data: [] }))
    expect(await restoreBackupExtras(supabase, {})).toBe(true)
    expect(calls).toEqual([])
  })

  test('restore writes the halls of the file and removes the others', async () => {
    const { supabase, calls } = client((call) =>
      call.op === 'upsert' ? { data: [{ id: H1 }] } : { data: [{ id: 1 }] }
    )
    const ok = await restoreBackupExtras(supabase, {
      ancestral_halls: [hallRow(H1)],
      family_settings: { introduction: 'Lời giới thiệu', kinship_terms: {} }
    })
    expect(ok).toBe(true)
    const [upsert, remove, settings] = calls
    expect(upsert).toMatchObject({ table: 'ancestral_halls', op: 'upsert' })
    expect((upsert.payload as { id: string }[])[0].id).toBe(H1)
    expect(remove).toMatchObject({ table: 'ancestral_halls', op: 'delete' })
    expect(JSON.stringify(remove.filters)).toContain(H1)
    expect(settings).toMatchObject({ table: 'family_settings', op: 'update' })
    expect(settings.payload).toMatchObject({ introduction: 'Lời giới thiệu' })
  })

  test('a failed write is reported and nothing is removed after it', async () => {
    const { supabase, calls } = client((call) =>
      call.op === 'upsert' ? { error: { message: 'denied' } } : { data: [] }
    )
    expect(
      await restoreBackupExtras(supabase, { ancestral_halls: [hallRow(H1)] })
    ).toBe(false)
    expect(calls.map((call) => call.op)).toEqual(['upsert'])
  })
})
