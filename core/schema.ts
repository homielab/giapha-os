// The tables of the family tree, described once for every data source. The local connector
// builds its SQL and converts values from this description; the row types the repositories
// return are derived from it. The Postgres side is docs/schema.sql and docs/migrations.

export type ColumnType =
  'uuid' | 'text' | 'integer' | 'boolean' | 'json' | 'timestamp'

/** What an insert stores when it leaves the column out. */
export type ColumnDefault =
  | { kind: 'uuid' }
  | { kind: 'now' }
  | { kind: 'value'; value: string | number | boolean }

export interface ColumnDef {
  readonly type: ColumnType
  readonly nullable: boolean
  readonly default?: ColumnDefault
  /** The only values a text column accepts. */
  readonly values?: readonly string[]
  /** The table whose primary key this column points to; its rows go when that row goes. */
  readonly references?: string
}

/**
 * One column. `T` is the TypeScript type of its values and `Optional` says whether an insert
 * may leave it out; both exist only at compile time.
 */
export interface Column<
  T = unknown,
  Optional extends boolean = boolean
> extends ColumnDef {
  readonly __value?: T
  readonly __optional?: Optional
}

export interface Table {
  readonly columns: Readonly<Record<string, Column>>
  readonly primaryKey: string
  /** Column sets that must be unique together. */
  readonly unique?: readonly (readonly string[])[]
  /** Named row rules, as SQL both Postgres and SQLite understand. */
  readonly checks?: Readonly<Record<string, string>>
  /** Timestamp column set to the current time on every update. */
  readonly touchOnUpdate?: string
}

const column = <T>(type: ColumnType, extra: Partial<ColumnDef> = {}) =>
  ({ type, nullable: false, ...extra }) as Column<T, false>

const uuid = () => column<string>('uuid')
const text = <T extends string = string>(values?: readonly T[]) =>
  column<T>('text', values ? { values } : {})
const integer = () => column<number>('integer')
const boolean = () => column<boolean>('boolean')
const timestamp = () => column<string>('timestamp')
/** A JSON value, stored as text by SQLite and as jsonb by Postgres. */
export const json = <T = unknown>() => column<T>('json')

const nullable = <T>(col: Column<T, boolean>) =>
  ({ ...col, nullable: true }) as Column<T | null, true>
const withDefault = <T>(col: Column<T, boolean>, value: ColumnDefault) =>
  ({ ...col, default: value }) as Column<T, true>
const references = <T, O extends boolean>(col: Column<T, O>, table: string) =>
  ({ ...col, references: table }) as Column<T, O>

const id = () => withDefault(uuid(), { kind: 'uuid' })
const now = () => withDefault(timestamp(), { kind: 'now' })
const flag = () => withDefault(boolean(), { kind: 'value', value: false })

export const GENDERS = ['male', 'female', 'other'] as const
export const RELATIONSHIP_TYPES = [
  'marriage',
  'biological_child',
  'adopted_child'
] as const

export const SCHEMA = {
  persons: {
    columns: {
      id: id(),
      full_name: text(),
      gender: text(GENDERS),
      birth_year: nullable(integer()),
      birth_month: nullable(integer()),
      birth_day: nullable(integer()),
      death_year: nullable(integer()),
      death_month: nullable(integer()),
      death_day: nullable(integer()),
      death_lunar_year: nullable(integer()),
      death_lunar_month: nullable(integer()),
      death_lunar_day: nullable(integer()),
      is_deceased: flag(),
      is_in_law: flag(),
      birth_order: nullable(integer()),
      generation: nullable(integer()),
      other_names: nullable(text()),
      avatar_url: nullable(text()),
      note: nullable(text()),
      burial_place: nullable(text()),
      created_at: now(),
      updated_at: now()
    },
    primaryKey: 'id',
    touchOnUpdate: 'updated_at'
  },
  relationships: {
    columns: {
      id: id(),
      type: text(RELATIONSHIP_TYPES),
      person_a: references(uuid(), 'persons'),
      person_b: references(uuid(), 'persons'),
      note: nullable(text()),
      created_at: now(),
      updated_at: now()
    },
    primaryKey: 'id',
    unique: [['person_a', 'person_b', 'type']],
    checks: { no_self_relationship: 'person_a <> person_b' },
    touchOnUpdate: 'updated_at'
  }
} as const satisfies Record<string, Table>

export type TableName = keyof typeof SCHEMA
type Columns<T extends TableName> = (typeof SCHEMA)[T]['columns']

/** A stored row of table `T`. */
export type Row<T extends TableName> = {
  -readonly [C in keyof Columns<T>]: Columns<T>[C] extends Column<
    infer V,
    boolean
  >
    ? V
    : never
}
export type ColumnName<T extends TableName> = keyof Row<T> & string
export type PrimaryKey<T extends TableName> = (typeof SCHEMA)[T]['primaryKey']

type OptionalColumn<T extends TableName> = {
  [C in ColumnName<T>]: Columns<T>[C] extends Column<unknown, true> ? C : never
}[ColumnName<T>]

/** A row to insert: columns with a default, and nullable ones, may be left out. */
export type NewRow<T extends TableName> = Omit<Row<T>, OptionalColumn<T>> &
  Partial<Pick<Row<T>, OptionalColumn<T>>>

export type PersonRow = Row<'persons'>
export type RelationshipRow = Row<'relationships'>

/** The description of a table by its name, for code that handles any table. */
export function tableOf(name: string): Table | undefined {
  return (SCHEMA as Record<string, Table>)[name]
}
