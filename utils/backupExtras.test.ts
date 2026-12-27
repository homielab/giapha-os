import { describe, expect, test } from 'bun:test'

import {
  areValidExtras,
  MAX_HALLS,
  meritToExport,
  toHallExport
} from '@/utils/backupExtras'
import { emptyHallInput, parseHallInput } from '@/utils/hall'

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

  test('a merit book belongs to the halls of its file, each entry once', () => {
    const entry = meritToExport({
      id: '99999999-9999-4999-8999-999999999999',
      hallId: H1,
      name: 'Vạn Trí Minh',
      personId: null,
      anonymous: true,
      amount: 500_000,
      day: '2026-02-17',
      purpose: '',
      note: ''
    })
    const file = (hall_merit_entries: unknown) => ({
      ancestral_halls: [hallRow(H1)],
      hall_merit_entries
    })
    expect(areValidExtras(file([entry]))).toBe(true)
    expect(areValidExtras(file([]))).toBe(true)
    expect(areValidExtras(file([entry, entry]))).toBe(false)
    expect(areValidExtras(file([{ ...entry, hall_id: H2 }]))).toBe(false)
    expect(areValidExtras(file([{ ...entry, amount: -1 }]))).toBe(false)
    expect(areValidExtras(file('x'))).toBe(false)
    expect(areValidExtras({ hall_merit_entries: [entry] })).toBe(false)
    // A hall row from before the book has none of its columns: kept that way.
    const { merit_enabled, merit_account, ...older } = hallRow(H1)
    void merit_enabled
    void merit_account
    expect(toHallExport(older)).not.toHaveProperty('merit_account')
  })
})
