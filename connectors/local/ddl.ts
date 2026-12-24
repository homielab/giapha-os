import type { Column, Table } from '@/core'

const SQL_TYPES: Record<Column['type'], string> = {
  uuid: 'TEXT',
  text: 'TEXT',
  integer: 'INTEGER',
  boolean: 'INTEGER',
  json: 'TEXT',
  timestamp: 'TEXT'
}

export const quote = (name: string) => `"${name.replace(/"/g, '""')}"`
const text = (value: string) => `'${value.replace(/'/g, "''")}'`

/**
 * The `CREATE TABLE` of a schema table in SQLite. Defaults are not part of it: the gateway
 * fills them in, so an insert returns exactly what was stored.
 */
export function createTableSql(name: string, table: Table): string {
  const lines = Object.entries(table.columns).map(([column, def]) => {
    const parts = [quote(column), SQL_TYPES[def.type]]
    if (column === table.primaryKey) parts.push('PRIMARY KEY')
    if (!def.nullable) parts.push('NOT NULL')
    if (def.type === 'boolean') parts.push(`CHECK (${quote(column)} IN (0, 1))`)
    if (def.values) {
      parts.push(
        `CHECK (${quote(column)} IN (${def.values.map(text).join(', ')}))`
      )
    }
    if (def.references) {
      parts.push(`REFERENCES ${quote(def.references)} ON DELETE CASCADE`)
    }
    return parts.join(' ')
  })
  for (const columns of table.unique ?? []) {
    lines.push(`UNIQUE (${columns.map(quote).join(', ')})`)
  }
  for (const [check, sql] of Object.entries(table.checks ?? {})) {
    lines.push(`CONSTRAINT ${quote(check)} CHECK (${sql})`)
  }
  return `CREATE TABLE IF NOT EXISTS ${quote(name)} (\n  ${lines.join(',\n  ')}\n)`
}
