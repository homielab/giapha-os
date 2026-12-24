import { tableOf, type Table } from '@/core'

import { ConnectorError } from './errors'
import type { Condition, Filter, Order, Scalar } from './types'

// What both gateways do to a request before they translate it, so they cannot drift apart.

export const eq = <C extends string>(column: C, value: Scalar) =>
  ({ op: 'eq', column, value }) as const
export const neq = <C extends string>(column: C, value: Scalar) =>
  ({ op: 'neq', column, value }) as const
export const gte = <C extends string>(column: C, value: Scalar) =>
  ({ op: 'gte', column, value }) as const
export const like = <C extends string>(column: C, pattern: string) =>
  ({ op: 'like', column, pattern }) as const
export const isIn = <C extends string>(column: C, values: readonly Scalar[]) =>
  ({ op: 'in', column, values }) as const
export const notIn = <C extends string>(column: C, values: readonly Scalar[]) =>
  ({ op: 'notIn', column, values }) as const
export const isNull = <C extends string>(column: C) =>
  ({ op: 'isNull', column }) as const
export const notNull = <C extends string>(column: C) =>
  ({ op: 'notNull', column }) as const
export const or = <C extends string>(...any: Condition<C>[]) =>
  ({ op: 'or', any }) as const

/** Makes `value` match literally inside a `like` pattern: `like('note', `%${escapeLike(v)}%`)`. */
export function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, '\\$&')
}

export function requireTable(name: string): Table {
  const table = tableOf(name)
  if (!table) {
    throw new ConnectorError('missing_table', `Unknown table "${name}"`)
  }
  return table
}

/** Column names end up inside SQL and filter strings: only the ones of the schema pass. */
export function requireColumns(
  tableName: string,
  table: Table,
  columns: Iterable<string>
) {
  for (const name of columns) {
    if (!Object.hasOwn(table.columns, name)) {
      throw new ConnectorError(
        'missing_column',
        `Unknown column "${name}" of table "${tableName}"`
      )
    }
  }
}

/** Marks a `where` no row can match: the gateway answers without asking the database. */
export const NO_ROWS = Symbol('no rows')

function simplify(condition: Condition): Condition | typeof NO_ROWS | null {
  if (condition.op === 'in' && condition.values.length === 0) return NO_ROWS
  if (condition.op === 'notIn' && condition.values.length === 0) return null
  return condition
}

/**
 * Checks the column names and removes the empty lists no database agrees on: `in` nothing
 * matches no row, `notIn` nothing matches every row.
 */
export function normalizeWhere(
  tableName: string,
  table: Table,
  where: readonly Filter[] = []
): Filter[] | typeof NO_ROWS {
  const result: Filter[] = []
  for (const filter of where) {
    if (filter.op !== 'or') {
      requireColumns(tableName, table, [filter.column])
      const simple = simplify(filter)
      if (simple === NO_ROWS) return NO_ROWS
      if (simple) result.push(simple)
      continue
    }
    requireColumns(
      tableName,
      table,
      filter.any.map((c) => c.column)
    )
    const any = filter.any.map(simplify)
    // One branch that matches every row makes the whole `or` true.
    if (any.includes(null)) continue
    const possible = any.filter((c): c is Condition => c !== NO_ROWS)
    if (possible.length === 0) return NO_ROWS
    result.push(
      possible.length === 1 ? possible[0] : { op: 'or', any: possible }
    )
  }
  return result
}

/** An update or delete of a whole table is never what a caller meant. */
export function requireWhere(action: string, where: readonly Filter[]) {
  if (where.length === 0) {
    throw new ConnectorError('invalid_query', `${action} needs a filter`)
  }
}

export interface ResolvedOrder {
  column: string
  descending: boolean
  nullsFirst: boolean
}

/** The order with its defaults spelled out and the primary key as the last, unique step. */
export function resolveOrder(
  tableName: string,
  table: Table,
  orderBy: readonly Order[] = []
): ResolvedOrder[] {
  requireColumns(
    tableName,
    table,
    orderBy.map((o) => o.column)
  )
  const order = orderBy.map((o) => {
    const descending = o.descending === true
    return {
      column: o.column,
      descending,
      nullsFirst: o.nulls ? o.nulls === 'first' : descending
    }
  })
  for (const column of table.primaryKey) {
    if (!order.some((o) => o.column === column)) {
      order.push({ column, descending: false, nullsFirst: false })
    }
  }
  return order
}

/** The keys of the rows of one insert, in a stable order; every row is written with all of them. */
export function writtenColumns(rows: readonly object[]): string[] {
  const names = new Set<string>()
  for (const row of rows) {
    for (const [name, value] of Object.entries(row)) {
      if (value !== undefined) names.add(name)
    }
  }
  return [...names]
}
