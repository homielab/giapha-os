import { LOCAL_USER_ID, type Table } from '@/core'

import { ConnectorError } from '../errors'
import {
  NO_ROWS,
  normalizeWhere,
  requireColumns,
  requireTable,
  requireWhere,
  resolveOrder,
  writtenColumns
} from '../query'
import type { Condition, Filter, Gateway, Order } from '../types'
import { fromSql, toSql } from './convert'
import type { SqlDriver, SqlValue } from './driver'
import { toConnectorError } from './errors'

type Rows = Record<string, unknown>[]

const quote = (name: string) => `"${name.replace(/"/g, '""')}"`

/**
 * The new `updated_at` of a row that exists; its one parameter is the current time. When the
 * row was already written in this millisecond (or the clock went back), it is a millisecond
 * after the row's own value. So every write leaves a new, later value: someone else's change
 * is always noticed, and the table's trigger, which moves an `updated_at` that stayed the
 * same, never changes the row after RETURNING has read it.
 */
const touched = (name: string) => {
  const own = quote(name)
  return `${own} = max(?, strftime('%Y-%m-%dT%H:%M:%fZ', ${own}, '+0.001 seconds'))`
}

/** SQLite allows 32,766 parameters in one statement; stay well below. */
const MAX_PARAMS = 20_000

interface Sql {
  text: string
  params: SqlValue[]
}

function conditionSql(table: Table, c: Condition): Sql {
  const name = quote(c.column)
  const value = (v: unknown) => toSql(c.column, table.columns[c.column], v)
  switch (c.op) {
    case 'eq':
      return { text: `${name} = ?`, params: [value(c.value)] }
    case 'neq':
      return { text: `${name} <> ?`, params: [value(c.value)] }
    case 'gte':
      return { text: `${name} >= ?`, params: [value(c.value)] }
    case 'like':
      // Without ESCAPE, SQLite has no escape character and `\_` would not match `_`.
      return { text: `${name} LIKE ? ESCAPE '\\'`, params: [c.pattern] }
    case 'in':
    case 'notIn':
      return {
        text: `${name} ${c.op === 'in' ? 'IN' : 'NOT IN'} (${c.values.map(() => '?').join(', ')})`,
        params: c.values.map(value)
      }
    case 'isNull':
      return { text: `${name} IS NULL`, params: [] }
    case 'notNull':
      return { text: `${name} IS NOT NULL`, params: [] }
  }
}

function whereSql(table: Table, where: readonly Filter[]): Sql {
  if (where.length === 0) return { text: '', params: [] }
  const parts = where.map((f): Sql => {
    if (f.op !== 'or') return conditionSql(table, f)
    const any = f.any.map((c): Sql => {
      if (c.op !== 'and') return conditionSql(table, c)
      const parts = c.all.map((part) => conditionSql(table, part))
      return {
        text: `(${parts.map((s) => s.text).join(' AND ')})`,
        params: parts.flatMap((s) => s.params)
      }
    })
    return {
      text: `(${any.map((s) => s.text).join(' OR ')})`,
      params: any.flatMap((s) => s.params)
    }
  })
  return {
    text: ` WHERE ${parts.map((s) => s.text).join(' AND ')}`,
    params: parts.flatMap((s) => s.params)
  }
}

interface LooseSelect {
  columns?: readonly string[]
  where?: readonly Filter[]
  orderBy?: readonly Order[]
  limit?: number
  offset?: number
}

interface LooseWrite {
  returning?: readonly string[]
}

/** The gateway on a SQLite database, reached through `driver`. */
export function createLocalGateway(driver: SqlDriver): Gateway {
  async function run(table: Table, sql: string, params: SqlValue[]) {
    let rows: Record<string, SqlValue>[]
    try {
      rows = await driver.query(sql, params)
    } catch (err) {
      throw toConnectorError(err)
    }
    return rows.map((row) => {
      const converted: Record<string, unknown> = {}
      for (const [name, value] of Object.entries(row)) {
        const column = table.columns[name]
        converted[name] = column ? fromSql(column, value) : value
      }
      return converted
    })
  }

  const names = (columns: readonly string[]) => columns.map(quote).join(', ')

  const returning = (
    tableName: string,
    table: Table,
    options: LooseWrite | undefined
  ) => {
    const columns = options?.returning ?? table.primaryKey
    requireColumns(tableName, table, columns)
    return ` RETURNING ${names(columns)}`
  }

  function defaultOf(table: Table, name: string, now: string): unknown {
    const value = table.columns[name].default
    if (!value) return null
    if (value.kind === 'uuid') return crypto.randomUUID()
    if (value.kind === 'now') return now
    if (value.kind === 'user') return LOCAL_USER_ID
    return value.value
  }

  async function select(tableName: string, query: LooseSelect = {}) {
    const table = requireTable(tableName)
    const columns = query.columns ?? Object.keys(table.columns)
    requireColumns(tableName, table, columns)
    const where = normalizeWhere(tableName, table, query.where)
    if (where === NO_ROWS || query.limit === 0) return []
    const filter = whereSql(table, where)
    const order = resolveOrder(tableName, table, query.orderBy)
      .map(
        (o) =>
          // SQLite puts NULLs first by default and Postgres last: always say which.
          `${quote(o.column)} ${o.descending ? 'DESC' : 'ASC'} NULLS ${o.nullsFirst ? 'FIRST' : 'LAST'}`
      )
      .join(', ')
    const params = [...filter.params]
    let page = ''
    if (query.limit !== undefined || query.offset) {
      page = ' LIMIT ? OFFSET ?'
      params.push(query.limit ?? -1, query.offset ?? 0)
    }
    return run(
      table,
      `SELECT ${names(columns)} FROM ${quote(tableName)}${filter.text} ORDER BY ${order}${page}`,
      params
    )
  }

  async function count(tableName: string, where: readonly Filter[] = []) {
    const table = requireTable(tableName)
    const filters = normalizeWhere(tableName, table, where)
    if (filters === NO_ROWS) return 0
    const filter = whereSql(table, filters)
    const [row] = await run(
      table,
      `SELECT COUNT(*) AS "n" FROM ${quote(tableName)}${filter.text}`,
      filter.params
    )
    return Number(row.n)
  }

  async function write(
    tableName: string,
    rows: Rows,
    options: LooseWrite | undefined,
    onConflict?: readonly string[]
  ) {
    const table = requireTable(tableName)
    const tail = returning(tableName, table, options)
    if (onConflict) {
      if (onConflict.length === 0) {
        throw new ConnectorError('invalid_query', 'upsert needs onConflict')
      }
      requireColumns(tableName, table, onConflict)
    }
    if (rows.length === 0) return []
    const given = writtenColumns(rows)
    requireColumns(tableName, table, given)
    // Every column is written, so a row left without a value gets its default here and the
    // insert returns exactly what was stored.
    const columns = Object.keys(table.columns)
    const now = new Date().toISOString()

    let conflict = ''
    const conflictParams: SqlValue[] = []
    if (onConflict) {
      // Only the columns the caller gave are updated; a row that exists keeps its id and
      // its creation time. With nothing else to change, the no-op update still returns the row.
      const changed = given.filter(
        (name) => !onConflict.includes(name) && name !== table.touchOnUpdate
      )
      const updates = (changed.length > 0 ? changed : [onConflict[0]]).map(
        (name) => `${quote(name)} = excluded.${quote(name)}`
      )
      if (table.touchOnUpdate) {
        updates.push(touched(table.touchOnUpdate))
        conflictParams.push(now)
      }
      conflict = ` ON CONFLICT (${names(onConflict)}) DO UPDATE SET ${updates.join(', ')}`
    }

    const placeholders = `(${columns.map(() => '?').join(', ')})`
    const perStatement = Math.max(1, Math.floor(MAX_PARAMS / columns.length))
    const written: Rows = []
    for (let i = 0; i < rows.length; i += perStatement) {
      const chunk = rows.slice(i, i + perStatement)
      const params = chunk.flatMap((row) =>
        columns.map((name) =>
          toSql(
            name,
            table.columns[name],
            name === table.stampOnInsert
              ? now
              : row[name] === undefined
                ? defaultOf(table, name, now)
                : row[name]
          )
        )
      )
      written.push(
        ...(await run(
          table,
          `INSERT INTO ${quote(tableName)} (${names(columns)}) VALUES ${chunk.map(() => placeholders).join(', ')}${conflict}${tail}`,
          [...params, ...conflictParams]
        ))
      )
    }
    return written
  }

  async function update(
    tableName: string,
    changes: Record<string, unknown>,
    where: readonly Filter[],
    options?: LooseWrite
  ) {
    const table = requireTable(tableName)
    const tail = returning(tableName, table, options)
    requireWhere('update', where)
    const set = { ...changes }
    requireColumns(tableName, table, writtenColumns([set]))
    // Postgres does this in a trigger (handle_updated_at): the caller's value never wins.
    if (table.touchOnUpdate) delete set[table.touchOnUpdate]
    const columns = writtenColumns([set])
    const filters = normalizeWhere(tableName, table, where)
    if (filters === NO_ROWS) return []
    const assignments = columns.map((name) => `${quote(name)} = ?`)
    const params = columns.map((name) =>
      toSql(name, table.columns[name], set[name])
    )
    if (table.touchOnUpdate) {
      assignments.push(touched(table.touchOnUpdate))
      params.push(new Date().toISOString())
    }
    if (assignments.length === 0) return []
    const filter = whereSql(table, filters)
    return run(
      table,
      `UPDATE ${quote(tableName)} SET ${assignments.join(', ')}${filter.text}${tail}`,
      [...params, ...filter.params]
    )
  }

  async function remove(
    tableName: string,
    where: readonly Filter[],
    options?: LooseWrite
  ) {
    const table = requireTable(tableName)
    const tail = returning(tableName, table, options)
    requireWhere('remove', where)
    const filters = normalizeWhere(tableName, table, where)
    if (filters === NO_ROWS) return []
    const filter = whereSql(table, filters)
    return run(
      table,
      `DELETE FROM ${quote(tableName)}${filter.text}${tail}`,
      filter.params
    )
  }

  return {
    select,
    count,
    insert: (table: string, rows: Rows, options?: LooseWrite) =>
      write(table, rows, options),
    update,
    remove,
    upsert: (
      table: string,
      rows: Rows,
      options: LooseWrite & { onConflict: readonly string[] }
    ) => write(table, rows, options, options.onConflict)
  } as unknown as Gateway
}
