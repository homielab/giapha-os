import { describe, expect, test } from 'bun:test'

import { interpolate } from '@/lib/i18n/interpolate'
import { messages, type TranslationKey } from '@/lib/i18n/messages'

import { hallErrorMessage, occasionLabel } from './messages'
import type { HallError } from './parse'
import type { Hall } from './types'

const t = (key: TranslationKey, values?: Record<string, string | number>) =>
  interpolate(messages.vi[key], values)

describe('hall messages', () => {
  test('every reason a hall cannot be stored has its own words', () => {
    const errors: HallError[] = [
      { code: 'nameRequired' },
      { code: 'tooLong', field: 'name', max: 10 },
      { code: 'tooMany', field: 'ceremonies', max: 3 },
      { code: 'badYear' },
      { code: 'badMapUrl' },
      { code: 'badCeremonyDate', name: 'Giỗ tổ' }
    ]
    const said = errors.map((error) => hallErrorMessage(error, t))
    expect(new Set(said).size).toBe(errors.length)
    expect(said.every(Boolean)).toBe(true)
    expect(said[5]).toContain('Giỗ tổ')
  })

  test('the occasion names the ceremonies of the day, and is empty on other days', () => {
    const hall = {
      id: 'h',
      name: 'Từ đường',
      ceremonies: [
        {
          id: 'c1',
          name: 'Lễ tế xuân',
          calendar: 'solar',
          month: 2,
          day: 15,
          note: ''
        }
      ],
      worshipped: []
    } as unknown as Hall
    expect(occasionLabel(hall, [], new Date(2026, 1, 15), t)).toBe('Lễ tế xuân')
    expect(occasionLabel(hall, [], new Date(2026, 1, 16), t)).toBe('')
  })
})
