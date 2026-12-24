import type { ColumnName, NewRow, PrimaryKey, Row, TableName } from '@/core'

// The interface every data source implements. It speaks in tables, columns and structured
// filters only: no SQL and no PostgREST filter strings cross it, so a repository written
// against it runs unchanged on Supabase (connectors/cloud) and on SQLite (connectors/local).
// connectors/contract holds the scenarios both implementations must pass.

export type Scalar = string | number | boolean

/**
 * One test on one column. Comparisons never match an empty (NULL) value: `neq` and `notIn`
 * leave such rows out, as SQL does; ask for them with `isNull`.
 *
 * `like` takes an SQL pattern (`%` any text, `_` one character, `\` before either to match it
 * literally; build it with `escapeLike`) and is case-sensitive. On Supabase a `*` in the
 * pattern matches any one character, because PostgREST cannot escape it.
 */
export type Condition<C extends string = string> =
  | { op: 'eq' | 'neq' | 'gte'; column: C; value: Scalar }
  | { op: 'like'; column: C; pattern: string }
  | { op: 'in' | 'notIn'; column: C; values: readonly Scalar[] }
  | { op: 'isNull' | 'notNull'; column: C }

/** Conditions that must all hold, as one branch of an `or`. */
export interface All<C extends string = string> {
  op: 'and'
  all: readonly Condition<C>[]
}

/** A condition, or `or`: at least one of its branches holds. Filters in a list all hold. */
export type Filter<C extends string = string> =
  Condition<C> | { op: 'or'; any: readonly (Condition<C> | All<C>)[] }

/**
 * Where empty values go is always sent to the database; left out, it is the Postgres default
 * (last when ascending, first when descending). Text is ordered by the database's own
 * collation, which differs between Postgres and SQLite: order names in code, not here.
 */
export interface Order<C extends string = string> {
  column: C
  descending?: boolean
  nulls?: 'first' | 'last'
}

export type Where<T extends TableName> = readonly Filter<ColumnName<T>>[]

export interface SelectQuery<T extends TableName, K extends ColumnName<T>> {
  /** Left out: every column the database has, also ones newer than this app. */
  columns?: readonly K[]
  where?: Where<T>
  /** The primary key is always added as the last order, so the result is deterministic. */
  orderBy?: readonly Order<ColumnName<T>>[]
  /** Left out: every matching row, however many. */
  limit?: number
  offset?: number
}

export interface WriteOptions<K extends string> {
  /** Columns of the written rows to return. Left out: the primary key. */
  returning?: readonly K[]
}

export interface UpsertOptions<
  T extends TableName,
  K extends string
> extends WriteOptions<K> {
  /** The unique columns that decide whether a row already exists. */
  onConflict: readonly ColumnName<T>[]
}

type Picked<T extends TableName, K extends ColumnName<T>> = Pick<Row<T>, K>

/**
 * Access to one table at a time. Every method rejects with a `ConnectorError`.
 *
 * Timestamps are ISO 8601 strings; compare them as instants (`Date.parse`), not as text:
 * SQLite stores UTC with milliseconds, Postgres answers with microseconds and an offset.
 */
export interface Gateway {
  select<T extends TableName, K extends ColumnName<T> = ColumnName<T>>(
    table: T,
    query?: SelectQuery<T, K>
  ): Promise<Picked<T, K>[]>

  count<T extends TableName>(table: T, where?: Where<T>): Promise<number>

  /** Columns left out get their default. */
  insert<T extends TableName, K extends ColumnName<T> = PrimaryKey<T>>(
    table: T,
    rows: readonly NewRow<T>[],
    options?: WriteOptions<K>
  ): Promise<Picked<T, K>[]>

  /**
   * Changes the rows matching `where` (required) and returns them: an empty result means no
   * row matched, or the user may not change it. Put the condition of a conditional update in
   * `where`.
   */
  update<T extends TableName, K extends ColumnName<T> = PrimaryKey<T>>(
    table: T,
    changes: Partial<Row<T>>,
    where: Where<T>,
    options?: WriteOptions<K>
  ): Promise<Picked<T, K>[]>

  /** Deletes the rows matching `where` (required) and returns them. */
  remove<T extends TableName, K extends ColumnName<T> = PrimaryKey<T>>(
    table: T,
    where: Where<T>,
    options?: WriteOptions<K>
  ): Promise<Picked<T, K>[]>

  /** Inserts each row, or updates the columns given when `onConflict` finds it. */
  upsert<T extends TableName, K extends ColumnName<T> = PrimaryKey<T>>(
    table: T,
    rows: readonly NewRow<T>[],
    options: UpsertOptions<T, K>
  ): Promise<Picked<T, K>[]>
}

/** One member of `Procedures.updateGenerations`: a column changes only when its key is present. */
export interface GenerationUpdate {
  id: string
  generation?: number | null
  birth_order?: number | null
  is_in_law?: boolean
}

/**
 * Operations the data source runs as one transaction. Each rejects with a `ConnectorError`;
 * `missing_procedure` means the database is older than the app.
 */
export interface Procedures {
  /** Changes every listed member or none; resolves to how many were changed. */
  updateGenerations(updates: readonly GenerationUpdate[]): Promise<number>
}

/** The files kept next to the data, by bucket (`avatars`…) and path inside it. */
export interface FileStore {
  /** Stores the file, replacing one already at that path. */
  upload(
    bucket: string,
    path: string,
    file: Blob,
    options: { contentType: string }
  ): Promise<void>
  remove(bucket: string, paths: readonly string[]): Promise<void>
}

/**
 * What a data source can do beyond its tables, known only at run time: screens ask the
 * connector, never an environment variable or the build.
 */
export interface Capabilities {
  /** Several people sign in, each with a role, and new accounts wait for approval. */
  accounts: boolean
}

/** Everything one data source offers. */
export interface Connector {
  gateway: Gateway
  files: FileStore
  procedures: Procedures
  capabilities: Capabilities
}
