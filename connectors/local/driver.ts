/** A value SQLite stores. Booleans, JSON and timestamps are converted by the gateway. */
export type SqlValue = string | number | null

/**
 * The few things the local gateway needs from SQLite, so the same gateway runs on bun:sqlite
 * in tests and on the app's native database.
 *
 * A driver opens its database with `PRAGMA foreign_keys = ON` (SQLite leaves it off) and
 * `PRAGMA case_sensitive_like = ON` (LIKE must tell `A` from `a`, as Postgres does);
 * connectors/contract checks both.
 */
export interface SqlDriver {
  /** Runs one statement with `?` parameters; the rows it returns, or none. */
  query(
    sql: string,
    params: readonly SqlValue[]
  ): Promise<Record<string, SqlValue>[]>

  /**
   * Runs the statements in order inside one transaction: all of them, or none when one
   * fails. There is no transaction across calls, so work that must not be half done is one
   * batch.
   */
  batch(statements: readonly SqlStatement[]): Promise<void>
}

export interface SqlStatement {
  sql: string
  params?: readonly SqlValue[]
}
