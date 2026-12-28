import { describe, expect, test } from 'bun:test'

import {
  meritAccountFromRow,
  meritEntryFromRow,
  meritRows,
  meritYears,
  NO_MERIT_ACCOUNT,
  parseAmountText,
  parseMeritAccount,
  parseMeritEntry,
  type MeritEntry
} from './merit'

const HALL = '11111111-1111-4111-8111-111111111111'
const PERSON = '22222222-2222-4222-8222-222222222222'

const input = (over: Record<string, unknown> = {}) => ({
  hallId: HALL,
  name: '  Trần   Văn A ',
  personId: PERSON,
  anonymous: false,
  amount: 500000,
  day: '2026-02-17',
  purpose: 'Tu sửa mái',
  note: '',
  ...over
})

describe('merit entries', () => {
  test('an entry is cleaned and kept', () => {
    const parsed = parseMeritEntry(input())
    expect(parsed).toEqual({
      entry: { ...input(), name: 'Trần Văn A' }
    })
  })

  test('what cannot be stored is refused with its reason', () => {
    const code = (over: Record<string, unknown>) => {
      const parsed = parseMeritEntry(input(over))
      return 'error' in parsed ? parsed.error.code : 'ok'
    }
    expect(code({ name: ' ' })).toBe('nameRequired')
    expect(code({ name: '', anonymous: true })).toBe('ok')
    expect(code({ amount: -1 })).toBe('badAmount')
    expect(code({ amount: 1.5 })).toBe('badAmount')
    expect(code({ amount: '100' })).toBe('badAmount')
    expect(code({ amount: 0 })).toBe('ok')
    expect(code({ day: '2026-02-30' })).toBe('badDay')
    expect(code({ day: '17/02/2026' })).toBe('badDay')
    expect(code({ purpose: 'x'.repeat(201) })).toBe('tooLong')
  })

  test('an anonymous entry keeps its name apart from the row members read', () => {
    const parsed = parseMeritEntry(input({ anonymous: true }))
    if ('error' in parsed) throw new Error('refused')
    const rows = meritRows(parsed.entry)
    expect(rows.entry.contributor_name).toBe('')
    expect(rows.entry.person_id).toBeNull()
    expect(rows.hidden).toEqual({
      contributor_name: 'Trần Văn A',
      person_id: PERSON
    })

    const stored = { id: HALL, ...rows.entry }
    // A member reads no name; an administrator reads the one kept apart.
    expect(meritEntryFromRow(stored).name).toBe('')
    expect(meritEntryFromRow(stored, rows.hidden!).name).toBe('Trần Văn A')
  })

  test('a named entry has nothing kept apart', () => {
    const parsed = parseMeritEntry(input())
    if ('error' in parsed) throw new Error('refused')
    const rows = meritRows(parsed.entry)
    expect(rows.hidden).toBeNull()
    expect(rows.entry.contributor_name).toBe('Trần Văn A')
  })

  test('the book is by year, newest first, with the total of each year', () => {
    const entry = (id: string, day: string, amount: number): MeritEntry => ({
      id,
      hallId: HALL,
      name: id,
      personId: null,
      anonymous: false,
      amount,
      day,
      purpose: '',
      note: ''
    })
    const years = meritYears([
      entry('a', '2025-03-01', 100),
      entry('b', '2026-01-05', 200),
      entry('c', '2026-08-20', 300),
      entry('d', '2025-12-31', 50)
    ])
    expect(years.map((y) => [y.year, y.total])).toEqual([
      [2026, 500],
      [2025, 150]
    ])
    expect(years[0].entries.map((e) => e.id)).toEqual(['c', 'b'])
  })
})

describe('the receiving account', () => {
  test('bank and number both empty is no account', () => {
    expect(parseMeritAccount({ bin: '', account: ' ', holder: 'x' })).toEqual(
      {}
    )
  })

  test('an account is kept without the spaces of its number', () => {
    expect(
      parseMeritAccount({
        bin: '970436',
        account: '0011 0012 34567',
        holder: ' TRAN VAN A ',
        note: 'Cong duc'
      })
    ).toEqual({
      bin: '970436',
      account: '0011001234567',
      holder: 'TRAN VAN A',
      note: 'Cong duc'
    })
  })

  test('an amount is read as typed, with separators only between groups of three', () => {
    for (const typed of [
      '1500000',
      '1.500.000',
      '1,500,000',
      ' 1 500 000 ',
      // Pasted from a bank app or a spreadsheet: no-break and narrow no-break spaces.
      '\u00A01\u00A0500\u00A0000\u00A0',
      '\u202F1\u202F500\u202F000\u202F',
      '1\u00A0500\u202F000'
    ])
      expect(parseAmountText(typed)).toBe(1_500_000)
    expect(parseAmountText('0')).toBe(0)
    expect(parseAmountText('500')).toBe(500)
    expect(parseAmountText('0500')).toBe(500)
    expect(parseAmountText('10.000')).toBe(10_000)
    for (const typed of [
      '0.500',
      '000,500',
      '0 500',
      '0\u00A0500',
      '1.500 000',
      '1.500\u00A0000',
      '1.5',
      '100,50',
      '1.500,000',
      '1..000',
      '.500',
      '1.5000',
      '-100',
      '1e6',
      '',
      '12345678901234'
    ])
      expect(parseAmountText(typed)).toBeNaN()
  })

  test('half an account, or a note too long, is refused', () => {
    expect(parseMeritAccount({ bin: '970436', account: '' })).toBeNull()
    expect(parseMeritAccount({ bin: '', account: '123' })).toBeNull()
    expect(parseMeritAccount({ bin: '97043', account: '123' })).toBeNull()
    expect(
      parseMeritAccount({ bin: '970436', account: '123', note: 'x'.repeat(51) })
    ).toBeNull()
  })

  test('a stored value that is not an account reads as none', () => {
    expect(meritAccountFromRow({})).toEqual(NO_MERIT_ACCOUNT)
    expect(meritAccountFromRow('x')).toEqual(NO_MERIT_ACCOUNT)
    expect(meritAccountFromRow({ bin: '970436', account: '123' })).toEqual({
      bin: '970436',
      account: '123',
      holder: '',
      note: ''
    })
  })
})
