import { describe, expect, test } from 'bun:test'

import type { TranslationKey } from '@/lib/i18n/messages'

import { shiftGenerationsError } from './shiftGenerations'

const t = (key: TranslationKey, values?: Record<string, unknown>) =>
  values ? `${key}:${JSON.stringify(values)}` : key

describe('shiftGenerationsError', () => {
  test('nothing to say when the descendants were moved', () => {
    expect(
      shiftGenerationsError({ status: 'ok', legacy: false }, t)
    ).toBeUndefined()
  })

  test('each failure has its own message', () => {
    const said = [
      { status: 'invalid_person' } as const,
      { status: 'invalid_delta' } as const,
      { status: 'relationships_unread' } as const,
      { status: 'generations_unread' } as const,
      { status: 'failed', legacy: false, error: 'down' } as const,
      { status: 'failed', legacy: true, error: 'down' } as const
    ].map((result) => shiftGenerationsError(result, t))
    expect(said.every(Boolean)).toBe(true)
    expect(new Set(said).size).toBe(said.length)
  })

  test('a database without the procedure is told to upgrade', () => {
    expect(
      shiftGenerationsError({ status: 'failed', legacy: true, error: 'x' }, t)
    ).toContain('generationUpgradeDatabase')
    expect(
      shiftGenerationsError({ status: 'failed', legacy: false, error: 'x' }, t)
    ).toContain('x')
  })
})
