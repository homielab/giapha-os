import type { SupabaseClient } from '@supabase/supabase-js'

import { fetchAllRows, SUPABASE_PAGE_SIZE } from '@/utils/supabase/fetchAll'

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
import type { All, Condition, Filter, Gateway, Order, Scalar } from '../types'
import { toConnectorError } from './errors'

type Rows = Record<string, unknown>[]
interface Result {
  data: Rows | null
  count?: number | null
  error: { message: string; code?: string } | null
}

/** The part of the supabase-js query builder the gateway uses. */
interface Builder extends PromiseLike<Result> {
  select(columns?: string, options?: { count: 'exact'; head: true }): Builder
  eq(column: string, value: Scalar): Builder
  neq(column: string, value: Scalar): Builder
  gte(column: string, value: Scalar): Builder
  like(column: string, pattern: string): Builder
  in(column: string, values: readonly Scalar[]): Builder
  is(column: string, value: null): Builder
  not(column: string, operator: string, value: string | null): Builder
  or(filters: string): Builder
  order(
    column: string,
    options: { ascending: boolean; nullsFirst: boolean }
  ): Builder
  range(from: number, to: number): Builder
}

interface TableBuilder {
  select: Builder['select']
  insert(rows: Rows, options: { defaultToNull: boolean }): Builder
  update(changes: Record<string, unknown>): Builder
  delete(): Builder
  upsert(
    rows: Rows,
    options: { onConflict: string; defaultToNull: boolean }
  ): Builder
}

/** PostgREST reads every `*` of a pattern as `%` and cannot escape it: `_` still matches it. */
const pattern = (value: string) => value.replace(/\*/g, '_')

/** A value inside a PostgREST filter string: text is quoted, so commas, dots and brackets stay text. */
function literal(value: Scalar): string {
  return typeof value === 'string'
    ? `"${value.replace(/[\\"]/g, '\\$&')}"`
    : String(value)
}

const list = (values: readonly Scalar[]) => `(${values.map(literal).join(',')})`

function orTerm(c: Condition | All): string {
  switch (c.op) {
    case 'and':
      return `and(${c.all.map(orTerm).join(',')})`
    case 'eq':
    case 'neq':
    case 'gte':
      return `${c.column}.${c.op}.${literal(c.value)}`
    case 'like':
      return `${c.column}.like.${literal(pattern(c.pattern))}`
    case 'in':
      return `${c.column}.in.${list(c.values)}`
    case 'notIn':
      return `${c.column}.not.in.${list(c.values)}`
    case 'isNull':
      return `${c.column}.is.null`
    case 'notNull':
      return `${c.column}.not.is.null`
  }
}

function applyFilters(builder: Builder, where: readonly Filter[]): Builder {
  let b = builder
  for (const f of where) {
    switch (f.op) {
      case 'eq':
        b = b.eq(f.column, f.value)
        break
      case 'neq':
        b = b.neq(f.column, f.value)
        break
      case 'gte':
        b = b.gte(f.column, f.value)
        break
      case 'like':
        b = b.like(f.column, pattern(f.pattern))
        break
      case 'in':
        b = b.in(f.column, f.values)
        break
      case 'notIn':
        b = b.not(f.column, 'in', list(f.values))
        break
      case 'isNull':
        b = b.is(f.column, null)
        break
      case 'notNull':
        b = b.not(f.column, 'is', null)
        break
      case 'or':
        b = b.or(f.any.map(orTerm).join(','))
        break
    }
  }
  return b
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

/**
 * The gateway on a Supabase client (the signed-in user's, so row-level security applies).
 * Reads without a `limit` page through PostgREST's 1,000-row cap until every row is read.
 */
export function createCloudGateway(client: SupabaseClient): Gateway {
  const from = (table: string) => client.from(table) as unknown as TableBuilder

  async function run(query: PromiseLike<Result>): Promise<Result> {
    let result: Result
    try {
      result = await query
    } catch (err) {
      throw toConnectorError(err)
    }
    if (result.error) throw toConnectorError(result.error)
    return result
  }

  const returned = (tableName: string, options: LooseWrite | undefined) => {
    const table = requireTable(tableName)
    const columns = options?.returning ?? table.primaryKey
    requireColumns(tableName, table, columns)
    return columns.join(', ')
  }

  async function select(tableName: string, query: LooseSelect = {}) {
    const table = requireTable(tableName)
    if (query.columns) requireColumns(tableName, table, query.columns)
    const where = normalizeWhere(tableName, table, query.where)
    if (where === NO_ROWS || query.limit === 0) return []
    const order = resolveOrder(tableName, table, query.orderBy)
    const columns = query.columns ? query.columns.join(', ') : '*'
    const offset = query.offset ?? 0

    const page = (first: number, last: number) => {
      let b = applyFilters(from(tableName).select(columns), where)
      for (const o of order) {
        b = b.order(o.column, {
          ascending: !o.descending,
          nullsFirst: o.nullsFirst
        })
      }
      return b.range(offset + first, offset + last)
    }

    // Self-hosted servers keep max_rows at 1,000 or more (README), so one request is enough.
    if (query.limit !== undefined && query.limit <= SUPABASE_PAGE_SIZE) {
      const { data } = await run(page(0, query.limit - 1))
      return data ?? []
    }
    const { data, error } = await fetchAllRows(page)
    if (error) throw toConnectorError(error)
    return query.limit === undefined ? data : data.slice(0, query.limit)
  }

  async function count(tableName: string, where: readonly Filter[] = []) {
    const filters = normalizeWhere(tableName, requireTable(tableName), where)
    if (filters === NO_ROWS) return 0
    const result = await run(
      applyFilters(
        from(tableName).select('*', { count: 'exact', head: true }),
        filters
      )
    )
    return result.count ?? 0
  }

  async function insert(tableName: string, rows: Rows, options?: LooseWrite) {
    const columns = returned(tableName, options)
    if (rows.length === 0) return []
    requireColumns(tableName, requireTable(tableName), writtenColumns(rows))
    const { data } = await run(
      from(tableName).insert(rows, { defaultToNull: false }).select(columns)
    )
    return data ?? []
  }

  async function update(
    tableName: string,
    changes: Record<string, unknown>,
    where: readonly Filter[],
    options?: LooseWrite
  ) {
    const table = requireTable(tableName)
    const columns = returned(tableName, options)
    requireWhere('update', where)
    requireColumns(tableName, table, writtenColumns([changes]))
    const filters = normalizeWhere(tableName, table, where)
    if (filters === NO_ROWS) return []
    const { data } = await run(
      applyFilters(from(tableName).update(changes), filters).select(columns)
    )
    return data ?? []
  }

  async function remove(
    tableName: string,
    where: readonly Filter[],
    options?: LooseWrite
  ) {
    const columns = returned(tableName, options)
    requireWhere('remove', where)
    const filters = normalizeWhere(tableName, requireTable(tableName), where)
    if (filters === NO_ROWS) return []
    const { data } = await run(
      applyFilters(from(tableName).delete(), filters).select(columns)
    )
    return data ?? []
  }

  async function upsert(
    tableName: string,
    rows: Rows,
    options: LooseWrite & { onConflict: readonly string[] }
  ) {
    const table = requireTable(tableName)
    const columns = returned(tableName, options)
    if (options.onConflict.length === 0) {
      throw new ConnectorError('invalid_query', 'upsert needs onConflict')
    }
    requireColumns(tableName, table, options.onConflict)
    if (rows.length === 0) return []
    requireColumns(tableName, table, writtenColumns(rows))
    const { data } = await run(
      from(tableName)
        .upsert(rows, {
          onConflict: options.onConflict.join(','),
          defaultToNull: false
        })
        .select(columns)
    )
    return data ?? []
  }

  return { select, count, insert, update, remove, upsert } as unknown as Gateway
}
