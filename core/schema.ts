// The tables of the family tree, described once for every data source. The local connector
// builds its SQL and converts values from this description; the row types the repositories
// return are derived from it. The databases themselves are written by hand, twice: Postgres
// in docs/schema.sql and docs/migrations, SQLite in connectors/local/migrations. A test
// (connectors/contract/schemaParity.test.ts) fails when the three stop agreeing.

export type ColumnType =
  'uuid' | 'text' | 'integer' | 'boolean' | 'json' | 'timestamp' | 'date'

/** What an insert stores when it leaves the column out. */
export type ColumnDefault =
  | { kind: 'uuid' }
  | { kind: 'now' }
  /** The signed-in user; on the device, `LOCAL_USER_ID`. */
  | { kind: 'user' }
  | { kind: 'value'; value: string | number | boolean }
  | { kind: 'json'; value: unknown }

export interface ColumnDef {
  readonly type: ColumnType
  readonly nullable: boolean
  readonly default?: ColumnDefault
  /** The only values a text column accepts. */
  readonly values?: readonly string[]
  /**
   * The table whose primary key this column points to, and what happens to this row when
   * that row is deleted: it goes too (`cascade`), or the column is emptied (`set null`).
   */
  readonly references?: { table: string; onDelete: 'cascade' | 'set null' }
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
  /** The columns that identify a row. */
  readonly primaryKey: readonly string[]
  /** Timestamp column set to the current time on every update. */
  readonly touchOnUpdate?: string
  /** Timestamp column an insert always sets to the current time, whatever the caller gave. */
  readonly stampOnInsert?: string
}

const column = <T>(type: ColumnType, extra: Partial<ColumnDef> = {}) =>
  ({ type, nullable: false, ...extra }) as Column<T, false>

const uuid = () => column<string>('uuid')
const text = <T extends string = string>(values?: readonly T[]) =>
  column<T>('text', values ? { values } : {})
const integer = () => column<number>('integer')
const boolean = () => column<boolean>('boolean')
const timestamp = () => column<string>('timestamp')
/** A calendar day, `YYYY-MM-DD`. */
const date = () => column<string>('date')
/** A JSON value, stored as text by SQLite and as jsonb by Postgres. */
export const json = <T = unknown>() => column<T>('json')

const nullable = <T>(col: Column<T, boolean>) =>
  ({ ...col, nullable: true }) as Column<T | null, true>
const withDefault = <T>(col: Column<T, boolean>, value: ColumnDefault) =>
  ({ ...col, default: value }) as Column<T, true>
const references = <T, O extends boolean>(
  col: Column<T, O>,
  table: string,
  onDelete: 'cascade' | 'set null' = 'cascade'
) => ({ ...col, references: { table, onDelete } }) as Column<T, O>

const id = () => withDefault(uuid(), { kind: 'uuid' })
const now = () => withDefault(timestamp(), { kind: 'now' })
const flag = (value = false) => withDefault(boolean(), { kind: 'value', value })
/** Text that is empty, never missing. */
const textOrEmpty = () => withDefault(text(), { kind: 'value', value: '' })
const list = () => withDefault(json<unknown[]>(), { kind: 'json', value: [] })

/**
 * The one user of a database on the device: the app has no accounts, so every row that
 * records who wrote it carries this id.
 */
export const LOCAL_USER_ID = '00000000-0000-4000-8000-000000000001'

export const GENDERS = ['male', 'female', 'other'] as const
export const RELATIONSHIP_TYPES = [
  'marriage',
  'biological_child',
  'adopted_child'
] as const
export const EVENT_RECURRENCES = [
  'none',
  'yearly_solar',
  'yearly_lunar'
] as const
export const HALL_KINDS = ['main', 'branch', 'family'] as const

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
    primaryKey: ['id'],
    touchOnUpdate: 'updated_at'
  },
  person_details_private: {
    columns: {
      person_id: references(uuid(), 'persons'),
      phone_number: nullable(text()),
      occupation: nullable(text()),
      current_residence: nullable(text()),
      created_at: now(),
      updated_at: now()
    },
    primaryKey: ['person_id'],
    touchOnUpdate: 'updated_at'
  },
  relationships: {
    columns: {
      id: id(),
      type: text(RELATIONSHIP_TYPES),
      person_a: references(uuid(), 'persons'),
      person_b: references(uuid(), 'persons'),
      note: nullable(text()),
      /** Only on a marriage, the year only on a divorce (checked by the database). */
      divorced: flag(),
      divorce_year: nullable(integer()),
      created_at: now(),
      updated_at: now()
    },
    primaryKey: ['id'],
    touchOnUpdate: 'updated_at'
  },
  custom_events: {
    columns: {
      id: id(),
      name: text(),
      content: nullable(text()),
      event_date: date(),
      location: nullable(text()),
      recurrence: withDefault(text(EVENT_RECURRENCES), {
        kind: 'value',
        value: 'none'
      }),
      created_by: withDefault(nullable(uuid()), { kind: 'user' }),
      created_at: now(),
      updated_at: now()
    },
    primaryKey: ['id'],
    touchOnUpdate: 'updated_at'
  },
  gallery_items: {
    columns: {
      id: id(),
      title: text(),
      description: nullable(text()),
      image_url: text(),
      event_date: nullable(date()),
      created_at: now(),
      created_by: nullable(uuid()),
      hall_id: references(nullable(uuid()), 'ancestral_halls', 'set null')
    },
    primaryKey: ['id']
  },
  gallery_item_persons: {
    columns: {
      gallery_item_id: references(uuid(), 'gallery_items'),
      person_id: references(uuid(), 'persons')
    },
    primaryKey: ['gallery_item_id', 'person_id']
  },
  // One row, id 1, for the whole family.
  family_settings: {
    columns: {
      id: withDefault(integer(), { kind: 'value', value: 1 }),
      introduction: textOrEmpty(),
      kinship_terms: withDefault(json<Record<string, unknown>>(), {
        kind: 'json',
        value: {}
      })
    },
    primaryKey: ['id']
  },
  // The members named in a hall are plain ids, not references: a restore re-creates every
  // member with the same id.
  ancestral_halls: {
    columns: {
      id: id(),
      name: text(),
      formal_name: textOrEmpty(),
      han_name: textOrEmpty(),
      kind: withDefault(text(HALL_KINDS), { kind: 'value', value: 'main' }),
      address: textOrEmpty(),
      map_url: textOrEmpty(),
      built_year: nullable(integer()),
      facing: textOrEmpty(),
      architecture: textOrEmpty(),
      introduction: textOrEmpty(),
      head_person_id: nullable(uuid()),
      head_name: textOrEmpty(),
      keeper_person_id: nullable(uuid()),
      keeper_name: textOrEmpty(),
      keeper_contact: textOrEmpty(),
      incense_enabled: flag(true),
      merit_enabled: flag(true),
      merit_account: withDefault(json<Record<string, unknown>>(), {
        kind: 'json',
        value: {}
      }),
      milestones: list(),
      worshipped: list(),
      inscriptions: list(),
      ceremonies: list(),
      sort_order: withDefault(integer(), { kind: 'value', value: 0 }),
      created_at: now()
    },
    primaryKey: ['id']
  },
  hall_incense_offerings: {
    columns: {
      id: id(),
      hall_id: references(uuid(), 'ancestral_halls'),
      user_id: withDefault(uuid(), { kind: 'user' }),
      offered_by: text(),
      occasion: textOrEmpty(),
      lit_at: now()
    },
    primaryKey: ['id'],
    // When the incense was lit is the data source's clock: an hour of burning is counted
    // from it (on Postgres the trigger check_incense_offering sets it).
    stampOnInsert: 'lit_at'
  },
  hall_incense_prayers: {
    columns: {
      offering_id: references(uuid(), 'hall_incense_offerings'),
      user_id: withDefault(uuid(), { kind: 'user' }),
      prayer: text()
    },
    primaryKey: ['offering_id']
  },
  hall_merit_entries: {
    columns: {
      id: id(),
      hall_id: references(uuid(), 'ancestral_halls'),
      /** Empty on an anonymous entry: the name is in `hall_merit_private`. */
      contributor_name: textOrEmpty(),
      person_id: nullable(uuid()),
      anonymous: flag(),
      /** Vietnamese đồng. */
      amount: integer(),
      contributed_on: date(),
      purpose: textOrEmpty(),
      note: textOrEmpty(),
      created_at: now()
    },
    primaryKey: ['id']
  },
  hall_merit_private: {
    columns: {
      entry_id: references(uuid(), 'hall_merit_entries'),
      contributor_name: textOrEmpty(),
      person_id: nullable(uuid())
    },
    primaryKey: ['entry_id']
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
export type PrimaryKey<T extends TableName> =
  (typeof SCHEMA)[T]['primaryKey'][number] & ColumnName<T>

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
