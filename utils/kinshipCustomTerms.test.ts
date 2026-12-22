import { describe, expect, test } from 'bun:test'

import {
  customKinshipTerm,
  MAX_CUSTOM_TERMS,
  parseKinshipTerms
} from './kinshipCustomTerms'

describe('customKinshipTerm', () => {
  const terms = { Bố: 'Ba', Bác: 'Bá', 'Ông nội': 'Nội' }

  test('replaces an exact term and keeps the others', () => {
    expect(customKinshipTerm('Bố', terms)).toBe('Ba')
    expect(customKinshipTerm('Bố vợ', terms)).toBe('Bố vợ')
    expect(customKinshipTerm('', terms)).toBe('')
    expect(customKinshipTerm('constructor', terms)).toBe('constructor')
  })

  test('replaces each alternative, unless the whole term has an entry', () => {
    expect(customKinshipTerm('Bác/Chú', terms)).toBe('Bá/Chú')
    expect(customKinshipTerm('Bác/Chú', { ...terms, 'Bác/Chú': 'Bác' })).toBe(
      'Bác'
    )
    expect(customKinshipTerm('Bố/Mẹ', { Bố: 'U', Mẹ: 'U' })).toBe('U')
  })

  test('replaces the relative in "Vợ của …"', () => {
    expect(customKinshipTerm('Vợ của Ông nội', terms)).toBe('Vợ của Nội')
  })
})

describe('parseKinshipTerms', () => {
  test('drops unusable entries and tidies the text', () => {
    expect(
      parseKinshipTerms({ ' Bố ': ' Ba  ơi ', Mẹ: '', Cô: 'Cô', Dì: 3 })
    ).toEqual({ Bố: 'Ba ơi' })
    expect(parseKinshipTerms(null)).toEqual({})
    expect(parseKinshipTerms(['a'])).toEqual({})
  })

  test('stops at the limit', () => {
    const many = Object.fromEntries(
      Array.from({ length: MAX_CUSTOM_TERMS + 5 }, (_, i) => [`t${i}`, 'x'])
    )
    expect(Object.keys(parseKinshipTerms(many))).toHaveLength(MAX_CUSTOM_TERMS)
  })
})
