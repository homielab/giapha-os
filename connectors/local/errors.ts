import { ConnectorError, type ConnectorErrorCode } from '../errors'
import { BatchChangesError } from './driver'

// SQLite's own messages are the one thing every driver passes on unchanged.
const MESSAGES: [RegExp, ConnectorErrorCode][] = [
  [/UNIQUE constraint failed/i, 'unique'],
  [/FOREIGN KEY constraint failed/i, 'foreign_key'],
  [/CHECK constraint failed/i, 'check'],
  [/NOT NULL constraint failed/i, 'not_null'],
  [/no such table/i, 'missing_table'],
  [/no such column|has no column named/i, 'missing_column']
]

/**
 * A rule the database enforces itself: its trigger fails with `GP001: reason`
 * (migrations/0002_enforce_rules.ts). A driver may put its own words before it.
 */
const RULE = /\b(GP\d{3}): (.+)$/

export function toConnectorError(error: unknown): ConnectorError {
  if (error instanceof ConnectorError) return error
  if (error instanceof BatchChangesError) {
    return new ConnectorError('conflict', error.message, { cause: error })
  }
  const message = error instanceof Error ? error.message : String(error)
  const rule = RULE.exec(message)
  if (rule) {
    return new ConnectorError('rule', rule[2], { cause: error, rule: rule[1] })
  }
  const code = MESSAGES.find(([test]) => test.test(message))?.[1] ?? 'unknown'
  return new ConnectorError(code, message, { cause: error })
}
