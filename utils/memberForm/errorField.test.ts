import { describe, expect, test } from 'bun:test'

import { tooLongField, validationErrorField } from './errorField'

const death = {
  day: '',
  month: '',
  year: '',
  lunarDay: '',
  lunarMonth: '',
  lunarYear: ''
} as const
const values = {
  birthDay: '',
  birthMonth: '',
  birthYear: '',
  birthOrder: '',
  death
} as const

describe('validationErrorField', () => {
  test('a count that is not whole names the count at fault', () => {
    expect(
      validationErrorField('invalidWholeNumber', { ...values, birthOrder: 1.5 })
    ).toBe('member-birth-order')
    expect(
      validationErrorField('invalidWholeNumber', { ...values, birthOrder: 2 })
    ).toBe('member-generation')
  })

  test('a message both dates can cause goes to the date at fault', () => {
    expect(
      validationErrorField('yearNotFourDigits', { ...values, birthYear: 85 })
    ).toBe('member-birth-day')
    expect(
      validationErrorField('yearNotFourDigits', {
        ...values,
        death: { ...death, lunarYear: 85 }
      })
    ).toBe('member-lunar-death-day')
    expect(
      validationErrorField('dayNeedsMonth', { ...values, birthDay: 3 })
    ).toBe('member-birth-day')
    expect(
      validationErrorField('dayNeedsMonth', {
        ...values,
        death: { ...death, day: 3 }
      })
    ).toBe('member-death-day')
  })

  test('name, birth and death messages go to their own field', () => {
    expect(validationErrorField('fullNameRequired', values)).toBe(
      'member-full-name'
    )
    expect(validationErrorField('birthInFuture', values)).toBe(
      'member-birth-day'
    )
    expect(validationErrorField('deathBeforeBirth', values)).toBe(
      'member-death-day'
    )
  })
})

test('a text over its limit names its own field', () => {
  expect(tooLongField('note')).toBe('member-note')
  expect(tooLongField('phone')).toBe('member-phone')
})
