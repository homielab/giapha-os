import type { Column } from '@/core'

import { ConnectorError } from '../errors'
import type { SqlValue } from './driver'

// SQLite has no boolean, JSON, UUID or timestamp type. The schema says what each column
// holds; these two functions are the only place values change shape.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// A date, then optionally a time and an offset. Only ISO 8601 means the same to JavaScript
// and to Postgres ('yesterday' is a timestamp to Postgres, 'Jan 1' a date to JavaScript).
const ISO =
  /^(\d{4}-\d{2}-\d{2})(?:[T ](\d{2}:\d{2})(?::(\d{2})(?:\.(\d+))?)?)?(?:(Z)|([+-]\d{2})(?::?(\d{2}))?)?$/

/** The instant of an ISO timestamp; without an offset it is UTC, as on Supabase. */
function instant(value: unknown): number {
  if (typeof value !== 'string') return NaN
  const match = ISO.exec(value.trim())
  if (!match) return NaN
  const [, date, time, seconds, fraction, , hours, minutes] = match
  const clock = `${time ?? '00:00'}:${seconds ?? '00'}.${(fraction ?? '').slice(0, 3).padEnd(3, '0')}`
  const offset = hours ? `${hours}:${minutes ?? '00'}` : 'Z'
  return Date.parse(`${date}T${clock}${offset}`)
}

/** A real calendar day written `YYYY-MM-DD`, the one spelling Postgres answers with. */
function isDay(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false
  }
  const time = Date.parse(`${value}T00:00:00Z`)
  return !Number.isNaN(time) && new Date(time).toISOString().startsWith(value)
}

const invalid = (name: string, value: unknown, expected: string) =>
  new ConnectorError(
    'invalid_value',
    `"${name}" needs ${expected}, got ${JSON.stringify(value)}`
  )

/** An application value as SQLite stores it. Rejects what Postgres would reject too. */
export function toSql(name: string, column: Column, value: unknown): SqlValue {
  if (value === null || value === undefined) return null
  switch (column.type) {
    case 'boolean':
      if (typeof value !== 'boolean')
        throw invalid(name, value, 'true or false')
      return value ? 1 : 0
    case 'integer':
      if (typeof value !== 'number' || !Number.isInteger(value)) {
        throw invalid(name, value, 'a whole number')
      }
      return value
    case 'json':
      return JSON.stringify(value)
    case 'uuid':
      if (typeof value !== 'string' || !UUID.test(value)) {
        throw invalid(name, value, 'a UUID')
      }
      // One spelling, so ids compare and sort as text the way Postgres sorts UUIDs.
      return value.toLowerCase()
    case 'timestamp': {
      const time = value instanceof Date ? value.getTime() : instant(value)
      if (Number.isNaN(time)) throw invalid(name, value, 'an ISO date and time')
      // One format (UTC, milliseconds), so timestamps compare and sort as text.
      return new Date(time).toISOString()
    }
    case 'date':
      if (!isDay(value)) throw invalid(name, value, 'a date (YYYY-MM-DD)')
      return value
    case 'text':
      if (typeof value !== 'string') throw invalid(name, value, 'text')
      if (column.values && !column.values.includes(value)) {
        throw invalid(name, value, `one of ${column.values.join(', ')}`)
      }
      return value
  }
}

/** A stored value as the application reads it. */
export function fromSql(column: Column, value: SqlValue): unknown {
  if (value === null) return null
  if (column.type === 'boolean') return value !== 0
  if (column.type === 'json') return JSON.parse(String(value))
  return value
}
