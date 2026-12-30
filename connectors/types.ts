import type {
  ColumnName,
  NewRow,
  PersonRow,
  PrimaryKey,
  RelationshipRow,
  Row,
  TableName
} from '@/core'
import type { PERSON_LIST_FIELDS } from '@/core/members/personColumns'
import type { AdminUserData, Profile, UserRole } from '@/core/types'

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

  /**
   * Replaces every member, relationship, private detail and custom event by those of the
   * payload. Photo tags: those of the payload, or without the key the ones stored now, for
   * the members and photos that exist afterwards.
   */
  restoreBackup(
    payload: RestorePayload,
    extras?: RestoreExtras
  ): Promise<RestoreResult>

  /** Adds the rows of the payload to what is stored; an id that exists already fails it all. */
  appendImport(payload: RestorePayload): Promise<RestoreCounts>

  /**
   * Merges one member into another: relationships and photo tags move to the kept member,
   * its empty fields take the other's values, the other member is deleted.
   */
  mergePersons(keepId: string, dropId: string): Promise<MergeSummary>
}

/** Rows written per section by `restoreBackup` and `appendImport`. */
export interface RestoreCounts {
  persons: number
  relationships: number
  person_details_private: number
  custom_events: number
}

/**
 * What `restoreBackup` and `appendImport` write (built by utils/backupPayload.ts). `version`
 * is the version of this contract; `counts` must equal the length of each section, so a
 * payload that lost rows on the way is refused.
 */
export interface RestorePayload {
  version: number
  counts: RestoreCounts
  persons: readonly object[]
  relationships: readonly object[]
  person_details_private: readonly object[]
  custom_events: readonly object[]
  /** Not part of `counts`: a tag whose photo or member is missing is skipped. */
  gallery_item_persons?: readonly object[] | null
}

/** What a backup holds besides the tree. A key left out leaves what is stored alone. */
export interface RestoreExtras {
  /** The halls become exactly these; a hall that keeps its id keeps its incense offerings. */
  halls?: readonly ({ id: string } & object)[]
  settings?: { introduction: string; kinship_terms: object }
  /**
   * The merit books of the halls become exactly these entries; `hidden` is who gave the
   * anonymous ones (rows of `hall_merit_private`).
   */
  merit?: {
    entries: readonly ({ id: string } & object)[]
    hidden: readonly ({ entry_id: string } & object)[]
  }
}

export interface RestoreResult {
  counts: RestoreCounts
  /**
   * True when the extras were written in the same transaction. False: this data source
   * restores the tree only, and the caller writes the extras afterwards.
   */
  extrasRestored: boolean
}

/** What `mergePersons` did, in rows and fields. */
export interface MergeSummary {
  relationships_moved: number
  relationships_dropped: number
  details_fields_filled: number
  person_fields_filled: number
}

/** A stored file, and optionally something that changes when its content does (`updated_at`). */
export interface FileRef {
  path: string
  version?: string | null
}

/** Addresses the browser can load files from, by path. */
export interface FileUrls {
  urls: Record<string, string>
  /** Epoch milliseconds after which the addresses must not be used; `Infinity`: never. */
  expiresAt: number
}

/**
 * The files kept next to the data, by bucket (`avatars`, `gallery`) and path inside it.
 * Every method rejects with a `ConnectorError`.
 */
export interface FileStore {
  /**
   * Stores the file. An avatar replaces the one already at its path; gallery files are
   * given a new name each time, and Supabase refuses a second one at the same path.
   */
  upload(
    bucket: string,
    path: string,
    file: Blob,
    options: { contentType: string }
  ): Promise<void>
  remove(bucket: string, paths: readonly string[]): Promise<void>
  /**
   * An address for each file. A file without one (it is gone, or the user may not see it) is
   * left out; rejects only when no address at all could be made.
   */
  urls(bucket: string, files: readonly FileRef[]): Promise<FileUrls>
  /** The file's content; `null` when it is not there or the user may not read it. */
  download(bucket: string, path: string): Promise<Blob | null>
}

/** A member as the named queries embed one: the columns of the member lists. */
export type LinkedPerson = Pick<PersonRow, (typeof PERSON_LIST_FIELDS)[number]>

type Link = Pick<RelationshipRow, 'id' | 'type' | 'note' | 'created_at'> &
  // Missing on a family's database that is not upgraded yet.
  Partial<Pick<RelationshipRow, 'divorced' | 'divorce_year'>>

/** A link of one member, with the member at its other end. */
export interface PersonLink extends Link {
  /** The end the asked member is at: `a` is the parent of a parent–child link. */
  side: 'a' | 'b'
  person: LinkedPerson
}

/** A marriage with both spouses; one is `null` when the user may not see that member. */
export interface Marriage extends Link {
  person_a: string
  person_b: string
  spouse_a: LinkedPerson | null
  spouse_b: LinkedPerson | null
}

export interface GalleryPageQuery {
  limit: number
  offset: number
  /** Only the photos this member is tagged in. */
  personId?: string
}

/**
 * The reads that join tables, which the gateway cannot express. Each has one implementation
 * per data source and a scenario in connectors/contract. Every method rejects with a
 * `ConnectorError`.
 */
export interface Queries {
  /** Every link of one member: those where they are `a` first, then those where they are `b`. */
  linksOfPerson(personId: string): Promise<PersonLink[]>
  /** The marriages in which at least one of the members is a spouse, each once, by id. */
  marriagesOf(personIds: readonly string[]): Promise<Marriage[]>
  /** How many parent–child links (biological and adopted) start at one of the parents. */
  countChildLinks(parentIds: readonly string[]): Promise<number>
  /**
   * Photos, newest first (event date, then when they were added), with how many there are
   * in all. An offset past the end gives no rows and the total.
   */
  galleryPage(
    query: GalleryPageQuery
  ): Promise<{ rows: Row<'gallery_items'>[]; total: number }>
}

/**
 * What a data source can do beyond its tables, known only at run time: screens ask the
 * connector, never an environment variable or the build.
 */
export interface Capabilities {
  /** Several people sign in, each with a role, and new accounts wait for approval. */
  accounts: boolean
}

/** Who is using the app. */
export interface SessionUser {
  id: string
  email: string | null
}

export interface CurrentSession {
  user: SessionUser
  /** `null`: the account has no profile yet, or it could not be read. */
  profile: Profile | null
}

export interface Session {
  /** The signed-in user, checked with the data source; `null` when nobody is signed in. */
  current(): Promise<CurrentSession | null>
}

/**
 * Why a sign-in or sign-up was refused, as the data source says it (`utils/authErrors.ts`
 * turns it into a message).
 */
export interface AccountFailure {
  code?: string
  message: string
}

export interface SignInResult {
  /** True when the user is signed in now. A sign-up may still wait for the email's link. */
  signedIn: boolean
  error: AccountFailure | null
}

export interface NewAccount {
  email: string
  password: string
  role: UserRole
  active: boolean
}

/**
 * Sign-in and the accounts of the people who may. Only a data source with
 * `capabilities.accounts` has it. A refused sign-in is an answer (`error`), not a rejection;
 * `signOut` and the administrator's methods reject with a `ConnectorError`.
 */
export interface Accounts {
  signIn(email: string, password: string): Promise<SignInResult>
  /** `confirmUrl`: where the link of the confirmation email leads. */
  signUp(
    email: string,
    password: string,
    confirmUrl: string
  ): Promise<SignInResult>
  /** Leaves the page for the provider's sign-in, which comes back to `redirectTo`. */
  signInWith(
    provider: 'google' | 'facebook',
    redirectTo: string
  ): Promise<{ error: AccountFailure | null }>
  signOut(): Promise<void>

  /** Every account; administrators only, like the methods below. */
  list(): Promise<AdminUserData[]>
  create(account: NewAccount): Promise<void>
  setRole(userId: string, role: UserRole): Promise<void>
  /** An inactive account signs in but sees nothing. */
  setActive(userId: string, active: boolean): Promise<void>
  remove(userId: string): Promise<void>

  /**
   * The one shared account that only reads: whether it can sign in now. `null` when the
   * data source has no such account yet (a database that was not upgraded).
   */
  guest(): Promise<{ enabled: boolean } | null>
  /** On: `password` is set each time (the first time creates the account). Off: locked. */
  setGuest(enabled: boolean, password?: string): Promise<void>
}

/** Everything one data source offers. */
export interface Connector {
  gateway: Gateway
  queries: Queries
  files: FileStore
  procedures: Procedures
  session: Session
  /** `null` exactly when `capabilities.accounts` is false. */
  accounts: Accounts | null
  capabilities: Capabilities
}
