/** A value SQLite stores. Booleans, JSON and timestamps are converted by the gateway. */
export type SqlValue = string | number | null

/**
 * The few things the local gateway needs from SQLite, so the same gateway runs on bun:sqlite
 * in tests and on the app's native database.
 *
 * A driver opens its database with `PRAGMA foreign_keys = ON` (SQLite leaves it off) and
 * `PRAGMA case_sensitive_like = ON` (LIKE must tell `A` from `a`, as Postgres does);
 * connectors/contract checks both. Every call runs on that one connection: a `PRAGMA` set
 * with `query` holds for the batches after it (`migrate` switches foreign keys off around
 * a table rebuild).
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
   * batch. A statement with `changes` must change exactly that many rows (rows changed by
   * triggers and cascades do not count); otherwise the batch fails with a
   * `BatchChangesError` and changes nothing.
   */
  batch(statements: readonly SqlStatement[]): Promise<void>
}

export interface SqlStatement {
  sql: string
  params?: readonly SqlValue[]
  /** How many rows the statement must change for the batch to go through. */
  changes?: number
}

/** A statement of a batch changed another number of rows than it had to: nothing was written. */
export class BatchChangesError extends Error {
  constructor(
    /** Position of the statement in the batch. */
    readonly index: number,
    readonly expected: number,
    readonly actual: number
  ) {
    super(
      `statement ${index} of the batch changed ${actual} rows instead of ${expected}`
    )
    this.name = 'BatchChangesError'
  }
}
