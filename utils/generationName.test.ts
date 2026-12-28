import { describe, expect, test } from 'bun:test'

import type { TranslationValues } from '@/lib/i18n/interpolate'
import { translate, type TranslationKey } from '@/lib/i18n/messages'

import { generationName } from './generationName'

describe('generationName', () => {
  test.each(['vi', 'en'] as const)(
    '%s: words first, then the number',
    (locale) => {
      const t = (key: TranslationKey, values?: TranslationValues) =>
        translate(locale, key, values)
      const names = Array.from({ length: 12 }, (_, i) =>
        generationName(i + 1, t)
      )
      expect(new Set(names).size).toBe(12)
      for (const name of names.slice(0, 10)) expect(name).not.toMatch(/\d/)
      expect(names[10]).toBe(t('lineageBookGeneration', { n: 11 }))
      expect(names.join('')).not.toContain('|')
    }
  )
})
