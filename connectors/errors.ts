/**
 * Why a data source refused or failed a request, in words that mean the same on Supabase and
 * on SQLite. Callers branch on `code`, never on a database's own error codes or messages.
 */
export type ConnectorErrorCode =
  /** A row with the same unique values already exists. */
  | 'unique'
  /** The row points to a row that does not exist, or is still pointed to. */
  | 'foreign_key'
  /** A row rule of the table refused the values. */
  | 'check'
  /** A required column was left empty. */
  | 'not_null'
  /** A value does not fit its column: not a UUID, a date, or one of the allowed words. */
  | 'invalid_value'
  /** The table does not exist: the database is older than the app. */
  | 'missing_table'
  /** A column does not exist: the database is older than the app, or the name is wrong. */
  | 'missing_column'
  /** A database procedure does not exist: the database is older than the app. */
  | 'missing_procedure'
  /** The rows are not what the request counted on (gone, or changed meanwhile): nothing was written. */
  | 'conflict'
  /** The signed-in user may not do this. */
  | 'permission'
  /** A business rule enforced by the database refused it; `rule` names it (`GP001`…). */
  | 'rule'
  /** The request itself is wrong, such as an update without a filter. */
  | 'invalid_query'
  | 'unknown'

export class ConnectorError extends Error {
  readonly code: ConnectorErrorCode
  readonly rule?: string

  constructor(
    code: ConnectorErrorCode,
    message: string,
    options: { cause?: unknown; rule?: string } = {}
  ) {
    super(message, { cause: options.cause })
    this.name = 'ConnectorError'
    this.code = code
    this.rule = options.rule
  }
}
