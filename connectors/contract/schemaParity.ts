import type { ColumnType, Table } from '@/core'

// One shape for the three descriptions of the database (Postgres, SQLite, core/schema.ts),
// and the comparison that names every table and column they disagree on.

export interface ColumnShape {
  /** What the column holds, in the words of the side that describes it. */
  type: string
  /** Left out by a side that does not promise it (old Postgres tables allow empty dates). */
  nullable?: boolean
  /** `<table> <on delete>` of a reference to another table of the family tree. */
  references?: string
  /** The allowed words of an enumerated column, when the side can list them. */
  values?: readonly string[]
}

export interface TableShape {
  columns: Record<string, ColumnShape>
  primaryKey: readonly string[]
}

export type SchemaShape = Record<string, TableShape>

/** How SQLite stores each kind of column. */
export const SQLITE_TYPES: Record<ColumnType, string> = {
  uuid: 'TEXT',
  text: 'TEXT',
  integer: 'INTEGER',
  boolean: 'INTEGER',
  json: 'TEXT',
  timestamp: 'TEXT',
  date: 'TEXT'
}

/** core/schema.ts in the shape of the databases; `type` maps a column kind to their word for it. */
export function describeSchema(
  schema: Readonly<Record<string, Table>>,
  type: (kind: ColumnType) => string = (kind) => kind
): SchemaShape {
  const shape: SchemaShape = {}
  for (const [name, table] of Object.entries(schema)) {
    const columns: Record<string, ColumnShape> = {}
    for (const [column, def] of Object.entries(table.columns)) {
      columns[column] = {
        type: type(def.type),
        nullable: def.nullable,
        ...(def.references && {
          references: `${def.references.table} ${def.references.onDelete}`
        }),
        ...(def.values && { values: def.values })
      }
    }
    shape[name] = { columns, primaryKey: table.primaryKey }
  }
  return shape
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

/**
 * Every difference between two descriptions, one sentence each; empty when they agree.
 * A property one side leaves undefined is not compared.
 */
export function schemaDifferences(
  [leftName, left]: readonly [string, SchemaShape],
  [rightName, right]: readonly [string, SchemaShape]
): string[] {
  const found: string[] = []
  const missing = (what: string, from: string, has: string) =>
    found.push(`${what} is in ${has} but not in ${from}`)

  for (const table of new Set([...Object.keys(left), ...Object.keys(right)])) {
    const a = left[table]
    const b = right[table]
    if (!a || !b) {
      missing(
        `table ${table}`,
        a ? rightName : leftName,
        a ? leftName : rightName
      )
      continue
    }
    for (const column of new Set([
      ...Object.keys(a.columns),
      ...Object.keys(b.columns)
    ])) {
      const x = a.columns[column]
      const y = b.columns[column]
      const name = `column ${table}.${column}`
      if (!x || !y) {
        missing(name, x ? rightName : leftName, x ? leftName : rightName)
        continue
      }
      const differs = (what: string, p: unknown, q: unknown) => {
        if (p === undefined || q === undefined || same(p, q)) return
        found.push(
          `${name}: ${what} is ${JSON.stringify(p)} in ${leftName} and ${JSON.stringify(q)} in ${rightName}`
        )
      }
      differs('type', x.type, y.type)
      differs('nullable', x.nullable, y.nullable)
      differs('references', x.references ?? null, y.references ?? null)
      differs('values', x.values, y.values)
    }
    if (!same(a.primaryKey, b.primaryKey)) {
      found.push(
        `table ${table}: primary key is ${JSON.stringify(a.primaryKey)} in ${leftName} and ${JSON.stringify(b.primaryKey)} in ${rightName}`
      )
    }
  }
  return found
}
