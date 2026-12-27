import { afterEach, beforeEach, describe, expect, test } from 'bun:test'

import { ConnectorError, type Gateway } from '@/connectors'
import {
  intercept,
  openSqlite,
  type TestConnector
} from '@/connectors/testing/sqlite'
import { MAX_INTRODUCTION } from '@/utils/familySettings'

import {
  loadFamilySettings,
  saveFamilyIntroduction,
  saveFamilySettings,
  saveKinshipTerms
} from '.'

let db: TestConnector
let logged: typeof console.error

// A database older than the app: it has no settings table.
const withoutTable = () =>
  new Proxy(db.gateway, {
    get: () => async () => {
      throw new ConnectorError('missing_table', 'family_settings')
    }
  }) as Gateway

beforeEach(async () => {
  db = await openSqlite()
  logged = console.error
  console.error = () => {}
})
afterEach(() => {
  console.error = logged
  db.close()
})

describe('family settings', () => {
  test('a new family has no introduction and no terms of its own', async () => {
    expect(await loadFamilySettings(db.gateway)).toEqual({
      introduction: '',
      kinshipTerms: {},
      status: 'ok'
    })
  })

  test('what is saved is what is loaded, each part on its own', async () => {
    expect(
      await saveFamilySettings(db.gateway, { introduction: 'Họ Vạn' })
    ).toBe('ok')
    expect(
      await saveFamilySettings(db.gateway, { kinship_terms: { Bố: 'Ba' } })
    ).toBe('ok')
    expect(await loadFamilySettings(db.gateway)).toEqual({
      introduction: 'Họ Vạn',
      kinshipTerms: { Bố: 'Ba' },
      status: 'ok'
    })
  })

  test('a save that changes nothing, or fails, is refused', async () => {
    const refusing = intercept(db.gateway, () => 'refuse')
    const failing = intercept(db.gateway, () => 'fail')
    expect(await saveFamilySettings(refusing, { introduction: 'x' })).toBe(
      'refused'
    )
    expect(await saveFamilySettings(failing, { introduction: 'x' })).toBe(
      'refused'
    )
    expect((await loadFamilySettings(db.gateway)).introduction).toBe('')
  })

  test('a database without the settings says so', async () => {
    expect(
      await saveFamilySettings(withoutTable(), { introduction: 'x' })
    ).toBe('missing')
    expect(await loadFamilySettings(withoutTable())).toEqual({
      introduction: '',
      kinshipTerms: {},
      status: 'missing'
    })
  })

  test('settings that cannot be read fall back to the defaults', async () => {
    for (const verdict of ['fail', 'refuse'] as const)
      expect(
        await loadFamilySettings(intercept(db.gateway, () => verdict))
      ).toEqual({ introduction: '', kinshipTerms: {}, status: 'error' })
  })

  test('the introduction is stored tidied, and one that is too long is not', async () => {
    expect(
      await saveFamilyIntroduction(db.gateway, '  Họ Vạn\r\nở Hà Nam \n')
    ).toBe('ok')
    expect((await loadFamilySettings(db.gateway)).introduction).toBe(
      'Họ Vạn\nở Hà Nam'
    )
    expect(
      await saveFamilyIntroduction(db.gateway, 'a'.repeat(MAX_INTRODUCTION + 1))
    ).toBe('too_long')
    expect(
      await saveFamilyIntroduction(
        intercept(db.gateway, () => 'refuse'),
        'x'
      )
    ).toBe('refused')
    expect((await loadFamilySettings(db.gateway)).introduction).toBe(
      'Họ Vạn\nở Hà Nam'
    )
  })

  test("the family's own terms are saved without touching the introduction", async () => {
    await saveFamilyIntroduction(db.gateway, 'Họ Vạn')
    expect(await saveKinshipTerms(db.gateway, { Bố: 'Ba' })).toBe('ok')
    expect(await loadFamilySettings(db.gateway)).toEqual({
      introduction: 'Họ Vạn',
      kinshipTerms: { Bố: 'Ba' },
      status: 'ok'
    })
    expect(await saveKinshipTerms(withoutTable(), { Bố: 'Ba' })).toBe('missing')
  })
})
