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

export function toConnectorError(error: unknown): ConnectorError {
  if (error instanceof ConnectorError) return error
  if (error instanceof BatchChangesError) {
    return new ConnectorError('conflict', error.message, { cause: error })
  }
  const message = error instanceof Error ? error.message : String(error)
  const code = MESSAGES.find(([test]) => test.test(message))?.[1] ?? 'unknown'
  return new ConnectorError(code, message, { cause: error })
}
