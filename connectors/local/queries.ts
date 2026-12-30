import type { Row, Table } from '@/core'
import { PERSON_LIST_FIELDS } from '@/core/members/personColumns'

import { requireTable } from '../query'
import type { LinkedPerson, Marriage, PersonLink, Queries } from '../types'
import { fromSql, toSql } from './convert'
import type { SqlDriver, SqlValue } from './driver'
import { toConnectorError } from './errors'

type SqlRow = Record<string, SqlValue>

/** Ids per statement: a marriage query binds each twice, far below SQLite's limit. */
const CHUNK = 5000

const LINK_FIELDS = [
  'id',
  'type',
  'note',
  'divorced',
  'divorce_year',
  'created_at'
] as const

const marks = (count: number) =>
  Array.from({ length: count }, () => '?').join(', ')

/** The member list columns of the joined `alias`, named `<alias>_<column>`. */
const personColumns = (alias: string) =>
  PERSON_LIST_FIELDS.map((f) => `${alias}."${f}" AS "${alias}_${f}"`).join(', ')

const linkColumns = (fields: readonly string[]) =>
  fields.map((f) => `r."${f}" AS "${f}"`).join(', ')

/** The named queries on SQLite: one SQL join each. */
export function createLocalQueries(driver: SqlDriver): Queries {
  const persons = requireTable('persons')
  const relationships = requireTable('relationships')
  const gallery = requireTable('gallery_items')

  const run = (sql: string, params: readonly SqlValue[]) =>
    driver.query(sql, params).catch((err) => {
      throw toConnectorError(err)
    })

  const read = (
    table: Table,
    fields: readonly string[],
    row: SqlRow,
    prefix = ''
  ) =>
    Object.fromEntries(
      fields.map((f) => [f, fromSql(table.columns[f], row[prefix + f] ?? null)])
    )

  /** The joined member, or `null` when the join found none. */
  const person = (row: SqlRow, alias: string): LinkedPerson | null =>
    row[`${alias}_id`] === null || row[`${alias}_id`] === undefined
      ? null
      : (read(persons, PERSON_LIST_FIELDS, row, `${alias}_`) as LinkedPerson)

  // Ids as SQLite stores them; one that is not a UUID is refused, as Postgres does.
  const uuid = (id: string) => toSql('id', persons.columns.id, id)
  const uuids = (ids: readonly string[]) => [...new Set(ids.map(uuid))]

  async function inChunks<T>(
    ids: readonly SqlValue[],
    load: (chunk: readonly SqlValue[]) => Promise<T[]>
  ): Promise<T[]> {
    const rows: T[] = []
    for (let i = 0; i < ids.length; i += CHUNK) {
      rows.push(...(await load(ids.slice(i, i + CHUNK))))
    }
    return rows
  }

  return {
    async linksOfPerson(personId) {
      const id = uuid(personId)
      const side = async (at: 'a' | 'b'): Promise<PersonLink[]> => {
        const [mine, other] =
          at === 'a' ? ['person_a', 'person_b'] : ['person_b', 'person_a']
        const rows = await run(
          `SELECT ${linkColumns(LINK_FIELDS)}, ${personColumns('p')}
           FROM relationships r JOIN persons p ON p.id = r."${other}"
           WHERE r."${mine}" = ? ORDER BY r.created_at, r.id`,
          [id]
        )
        return rows.map((row) => ({
          ...(read(relationships, LINK_FIELDS, row) as Omit<
            PersonLink,
            'side' | 'person'
          >),
          side: at,
          person: person(row, 'p')!
        }))
      }
      return [...(await side('a')), ...(await side('b'))]
    },

    async marriagesOf(personIds) {
      const fields = [...LINK_FIELDS, 'person_a', 'person_b']
      const rows = await inChunks(uuids(personIds), (chunk) =>
        run(
          `SELECT ${linkColumns(fields)}, ${personColumns('a')}, ${personColumns('b')}
           FROM relationships r
           LEFT JOIN persons a ON a.id = r.person_a
           LEFT JOIN persons b ON b.id = r.person_b
           WHERE r.type = 'marriage'
             AND (r.person_a IN (${marks(chunk.length)}) OR r.person_b IN (${marks(chunk.length)}))`,
          [...chunk, ...chunk]
        )
      )
      // A marriage between two members of different chunks comes back twice.
      const seen = new Set<SqlValue>()
      return rows
        .filter((row) => !seen.has(row.id) && !!seen.add(row.id))
        .map((row): Marriage => ({
          ...(read(relationships, fields, row) as Omit<
            Marriage,
            'spouse_a' | 'spouse_b'
          >),
          spouse_a: person(row, 'a'),
          spouse_b: person(row, 'b')
        }))
        .sort((x, y) => (x.id < y.id ? -1 : x.id > y.id ? 1 : 0))
    },

    async countChildLinks(parentIds) {
      const counts = await inChunks(uuids(parentIds), async (chunk) => {
        const [row] = await run(
          `SELECT COUNT(*) AS n FROM relationships
           WHERE type IN ('biological_child', 'adopted_child')
             AND person_a IN (${marks(chunk.length)})`,
          chunk
        )
        return [Number(row?.n ?? 0)]
      })
      return counts.reduce((sum, n) => sum + n, 0)
    },

    async galleryPage({ limit, offset, personId }) {
      const tagged = personId
        ? `WHERE EXISTS (SELECT 1 FROM gallery_item_persons t
                         WHERE t.gallery_item_id = g.id AND t.person_id = ?)`
        : ''
      const params = personId ? [uuid(personId)] : []
      const [rows, [count]] = await Promise.all([
        run(
          `SELECT g.* FROM gallery_items g ${tagged}
           ORDER BY g.event_date DESC NULLS LAST, g.created_at DESC, g.id ASC
           LIMIT ? OFFSET ?`,
          [...params, Math.max(0, limit), Math.max(0, offset)]
        ),
        run(`SELECT COUNT(*) AS n FROM gallery_items g ${tagged}`, params)
      ])
      const fields = Object.keys(gallery.columns)
      return {
        rows: rows.map(
          (row) => read(gallery, fields, row) as Row<'gallery_items'>
        ),
        total: Number(count?.n ?? 0)
      }
    }
  }
}
