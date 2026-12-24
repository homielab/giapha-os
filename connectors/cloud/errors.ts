import { ConnectorError, type ConnectorErrorCode } from '../errors'

// Postgres SQLSTATEs and PostgREST codes, named once here so nothing above the connector
// reads them.
const CODES: Record<string, ConnectorErrorCode> = {
  '23505': 'unique',
  '23503': 'foreign_key',
  '23514': 'check',
  '23502': 'not_null',
  '22P02': 'invalid_value',
  '22007': 'invalid_value',
  '22008': 'invalid_value',
  '22003': 'invalid_value',
  // Raised by the database functions: a payload they refuse, and rows that are gone.
  '22023': 'invalid_value',
  P0002: 'conflict',
  '42P01': 'missing_table',
  PGRST205: 'missing_table',
  '42703': 'missing_column',
  PGRST204: 'missing_column',
  '42501': 'permission'
}

/** Rules the database enforces itself raise `GP001`, `GP002`… (docs/migrations). */
const RULE = /^GP\d{3}$/

export function toConnectorError(error: unknown): ConnectorError {
  if (error instanceof ConnectorError) return error
  const { message, code } = (error ?? {}) as { message?: string; code?: string }
  const text =
    message || (error instanceof Error ? error.message : String(error))
  if (code && RULE.test(code)) {
    return new ConnectorError('rule', text, { cause: error, rule: code })
  }
  return new ConnectorError((code && CODES[code]) || 'unknown', text, {
    cause: error
  })
}
