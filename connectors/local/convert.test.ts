import { describe, expect, test } from 'bun:test'

import { json, SCHEMA } from '@/core'

import { ConnectorError } from '../errors'
import { fromSql, toSql } from './convert'

const { persons, custom_events: events } = SCHEMA
const store = (column: keyof typeof persons.columns, value: unknown) =>
  toSql(column, persons.columns[column], value)

describe('toSql', () => {
  test('booleans become 0 and 1', () => {
    expect(store('is_deceased', true)).toBe(1)
    expect(store('is_deceased', false)).toBe(0)
    expect(fromSql(persons.columns.is_deceased, 1)).toBe(true)
    expect(fromSql(persons.columns.is_deceased, 0)).toBe(false)
    expect(fromSql(persons.columns.is_deceased, null)).toBeNull()
  })

  test('json is stored as text and read back', () => {
    const column = json()
    const value = { terms: ['bác', 'chú'], count: 2 }
    const stored = toSql('settings', column, value)
    expect(typeof stored).toBe('string')
    expect(fromSql(column, stored)).toEqual(value)
  })

  test('uuids are stored in lower case', () => {
    expect(store('id', 'ABCDEF01-2345-4789-8ABC-DEF012345678')).toBe(
      'abcdef01-2345-4789-8abc-def012345678'
    )
  })

  test('timestamps are stored as UTC with milliseconds', () => {
    expect(store('created_at', '2020-01-02T03:04:05+07:00')).toBe(
      '2020-01-01T20:04:05.000Z'
    )
    expect(store('created_at', '2020-01-02 03:04:05.123456+00')).toBe(
      '2020-01-02T03:04:05.123Z'
    )
    // No offset means UTC, as on Supabase, not the device's time zone.
    expect(store('created_at', '2020-01-02T03:04:05')).toBe(
      '2020-01-02T03:04:05.000Z'
    )
    expect(store('created_at', '2020-01-02')).toBe('2020-01-02T00:00:00.000Z')
    expect(store('created_at', new Date(0))).toBe('1970-01-01T00:00:00.000Z')
  })

  test('empty values stay empty', () => {
    expect(store('note', null)).toBeNull()
    expect(store('note', undefined)).toBeNull()
  })

  test.each([
    ['is_deceased', 1],
    ['birth_year', '1950'],
    ['birth_year', 1950.5],
    ['id', 'abc'],
    ['created_at', 'yesterday'],
    ['created_at', 12],
    ['gender', 'unknown'],
    ['full_name', 5]
  ] as const)('rejects %s = %p', (column, value) => {
    expect(() => store(column, value)).toThrow(ConnectorError)
  })
})

describe('dates', () => {
  const day = (value: unknown) =>
    toSql('event_date', events.columns.event_date, value)

  test('a day is stored as written', () => {
    expect(day('2026-02-28')).toBe('2026-02-28')
  })

  test.each([
    '2026-02-30',
    '2026-2-3',
    '28/02/2026',
    '2026-02-28T00:00:00Z',
    20260228
  ])('rejects %p', (value) => {
    expect(() => day(value)).toThrow(ConnectorError)
  })
})
