import { LOCAL_USER_ID, SCHEMA, type Table, type TableName } from '@/core'

import { ConnectorError } from '../errors'
import type {
  MergeSummary,
  Procedures,
  RestoreCounts,
  RestoreExtras
} from '../types'
import { toSql } from './convert'
import {
  BatchChangesError,
  type SqlDriver,
  type SqlStatement,
  type SqlValue
} from './driver'
import { toConnectorError } from './errors'

// The database functions of the web version (docs/migrations: update_generations,
// restore_backup, append_import, merge_persons), on SQLite. Each checks its input, reads
// what it needs, then writes everything as one batch: all of it, or nothing. Where the
// outcome depends on what was read, the statements say how many rows they must change, so
// a database that changed in between fails the batch instead of being half merged.
// connectors/contract/procedures.test.ts runs both versions on the same data and compares
// the tables: a change here needs the same change in a Postgres migration.

type Json = Record<string, unknown>
type Stored = Record<string, SqlValue>

/** SQLite allows 32,766 parameters in one statement; stay well below. */
const MAX_PARAMS = 20_000

const SECTIONS = [
  'persons',
  'relationships',
  'person_details_private',
  'custom_events'
] as const
type Section = (typeof SECTIONS)[number]

// Same limits as the app (utils/backupPayload.ts) and the Postgres functions.
const MAX_ROWS: Record<Section, number> = {
  persons: 10_000,
  relationships: 30_000,
  person_details_private: 10_000,
  custom_events: 10_000
}
const MAX_TAGS = 100_000
const PAYLOAD_VERSION = 1

/** Every column of a member except the two the database stamps itself. */
const PERSON_COLUMNS = Object.keys(SCHEMA.persons.columns).filter(
  (name) => name !== 'created_at' && name !== 'updated_at'
)
const DETAIL_COLUMNS = [
  'person_id',
  'phone_number',
  'occupation',
  'current_residence'
]
const DETAIL_FIELDS = DETAIL_COLUMNS.slice(1)

/** Columns of the kept member that take the merged member's value when they are empty. */
const FILLED_WHEN_NULL = [
  'birth_year',
  'birth_month',
  'birth_day',
  'death_year',
  'death_month',
  'death_day',
  'death_lunar_year',
  'death_lunar_month',
  'death_lunar_day',
  'birth_order',
  'generation',
  'avatar_url'
]

const refuse = (message: string) => new ConnectorError('invalid_value', message)

const isObject = (value: unknown): value is Json =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const quote = (name: string) => `"${name}"`

/** Inserts of `rows` with exactly `columns`; the other columns get the table's defaults. */
function inserts(
  tableName: TableName,
  columns: readonly string[],
  rows: readonly Json[]
): SqlStatement[] {
  const table: Table = SCHEMA[tableName]
  const one = `(${columns.map(() => '?').join(', ')})`
  const perStatement = Math.max(1, Math.floor(MAX_PARAMS / columns.length))
  const statements: SqlStatement[] = []
  for (let i = 0; i < rows.length; i += perStatement) {
    const chunk = rows.slice(i, i + perStatement)
    statements.push({
      sql: `INSERT INTO ${quote(tableName)} (${columns.map(quote).join(', ')}) VALUES ${chunk.map(() => one).join(', ')}`,
      params: chunk.flatMap((row) =>
        columns.map((name) => toSql(name, table.columns[name], row[name]))
      ),
      changes: chunk.length
    })
  }
  return statements
}

type Sections = Record<Section, Json[]>

/** The checks of restore_backup and append_import, in their order and with their words. */
function checkPayload(payload: unknown, what: 'restore' | 'import'): Sections {
  const invalid = (rest: string) => refuse(`Invalid ${what} payload: ${rest}`)
  if (!isObject(payload)) throw invalid('expected a JSON object.')
  if (payload.version !== PAYLOAD_VERSION) {
    throw refuse(
      `Unsupported ${what} payload version: ${String(payload.version ?? 'missing')}. Update the app.`
    )
  }
  const counts = payload.counts
  if (!isObject(counts)) throw invalid('"counts" is missing.')
  for (const section of SECTIONS) {
    const rows = payload[section]
    if (!Array.isArray(rows)) throw invalid(`"${section}" must be an array.`)
    if (counts[section] !== rows.length) {
      throw invalid(
        `"${section}" has ${rows.length} rows, counts says ${String(counts[section] ?? 'missing')}.`
      )
    }
    if (!rows.every(isObject)) {
      throw invalid(`"${section}" holds something that is not a row.`)
    }
  }
  const sections = payload as unknown as Sections
  if (sections.persons.length === 0) {
    throw invalid(
      what === 'restore'
        ? 'the backup has no members.'
        : 'the file has no members.'
    )
  }
  if (
    SECTIONS.some((section) => sections[section].length > MAX_ROWS[section])
  ) {
    throw invalid('too many rows.')
  }
  return sections
}

/** The inserts both functions share; relationships get new ids, as on Postgres. */
function treeInserts(sections: Sections): SqlStatement[] {
  const now = new Date().toISOString()
  return [
    ...inserts(
      'persons',
      PERSON_COLUMNS,
      sections.persons.map((row) => ({
        ...row,
        is_deceased: row.is_deceased ?? false,
        is_in_law: row.is_in_law ?? false
      }))
    ),
    ...inserts(
      'relationships',
      [
        'id',
        'type',
        'person_a',
        'person_b',
        'note',
        'divorced',
        'divorce_year',
        'created_at'
      ],
      sections.relationships.map((row) => ({
        ...row,
        id: crypto.randomUUID(),
        divorced: row.divorced ?? false,
        // Spouse order follows created_at; a file without it gets the time of the import.
        created_at: row.created_at ?? now
      }))
    ),
    ...inserts(
      'person_details_private',
      DETAIL_COLUMNS,
      sections.person_details_private
    ),
    ...inserts(
      'custom_events',
      [
        'id',
        'name',
        'content',
        'event_date',
        'location',
        'recurrence',
        'created_by'
      ],
      sections.custom_events.map((row) => ({
        ...row,
        recurrence: row.recurrence || 'none',
        created_by: LOCAL_USER_ID
      }))
    )
  ]
}

const countsOf = (sections: Sections): RestoreCounts => ({
  persons: sections.persons.length,
  relationships: sections.relationships.length,
  person_details_private: sections.person_details_private.length,
  custom_events: sections.custom_events.length
})

/** Photo tags as one statement: a tag whose photo or member is missing is skipped. */
function tagInsert(tags: readonly Json[]): SqlStatement {
  const column = SCHEMA.gallery_item_persons.columns
  const pairs = tags
    .map((tag) => ({
      gallery_item_id: toSql(
        'gallery_item_id',
        column.gallery_item_id,
        tag.gallery_item_id
      ),
      person_id: toSql('person_id', column.person_id, tag.person_id)
    }))
    .filter((tag) => tag.gallery_item_id !== null && tag.person_id !== null)
  return {
    sql: `INSERT OR IGNORE INTO gallery_item_persons (gallery_item_id, person_id)
      SELECT DISTINCT json_extract(t.value, '$.gallery_item_id'), json_extract(t.value, '$.person_id')
      FROM json_each(?) AS t
      WHERE EXISTS (SELECT 1 FROM gallery_items i WHERE i.id = json_extract(t.value, '$.gallery_item_id'))
        AND EXISTS (SELECT 1 FROM persons p WHERE p.id = json_extract(t.value, '$.person_id'))`,
    params: [JSON.stringify(pairs)]
  }
}

/**
 * For a backup without photo tags (made before they existed): the tags stored now are set
 * aside before the members are deleted, which takes the tags along, and put back for the
 * members the backup restores. Both happen inside the batch, so no tag written just before
 * it is lost.
 */
const KEPT_TAGS = 'temp.restore_kept_tags'
const setTagsAside: SqlStatement[] = [
  { sql: `DROP TABLE IF EXISTS ${KEPT_TAGS}` },
  {
    sql: `CREATE TABLE ${KEPT_TAGS} AS SELECT gallery_item_id, person_id FROM gallery_item_persons`
  }
]
const putTagsBack: SqlStatement[] = [
  {
    sql: `INSERT OR IGNORE INTO gallery_item_persons (gallery_item_id, person_id)
      SELECT t.gallery_item_id, t.person_id FROM ${KEPT_TAGS} AS t
      WHERE EXISTS (SELECT 1 FROM gallery_items i WHERE i.id = t.gallery_item_id)
        AND EXISTS (SELECT 1 FROM persons p WHERE p.id = t.person_id)`
  },
  { sql: `DROP TABLE ${KEPT_TAGS}` }
]

/** The halls become exactly those given, the settings row takes the values given. */
function extrasStatements(extras: RestoreExtras): SqlStatement[] {
  const statements: SqlStatement[] = []
  if (extras.halls) {
    const table: Table = SCHEMA.ancestral_halls
    const ids: SqlValue[] = []
    for (const hall of extras.halls as readonly Json[]) {
      const columns = Object.keys(hall).filter(
        (name) => hall[name] !== undefined
      )
      const unknown = columns.find((name) => !(name in table.columns))
      if (unknown) {
        throw new ConnectorError(
          'missing_column',
          `ancestral_halls has no column "${unknown}"`
        )
      }
      const params = columns.map((name) =>
        toSql(name, table.columns[name], hall[name])
      )
      const changed = columns.filter((name) => name !== 'id')
      ids.push(toSql('id', table.columns.id, hall.id))
      statements.push({
        sql: `INSERT INTO ancestral_halls (${columns.map(quote).join(', ')}) VALUES (${columns.map(() => '?').join(', ')}) ON CONFLICT (id) DO ${
          changed.length > 0
            ? `UPDATE SET ${changed.map((name) => `${quote(name)} = excluded.${quote(name)}`).join(', ')}`
            : 'NOTHING'
        }`,
        params
      })
    }
    statements.push({
      sql: `DELETE FROM ancestral_halls${ids.length > 0 ? ` WHERE id NOT IN (${ids.map(() => '?').join(', ')})` : ''}`,
      params: ids
    })
  }
  if (extras.merit) {
    // After the halls: an entry belongs to one of them.
    statements.push({ sql: 'DELETE FROM hall_merit_entries', params: [] })
    const insert = (
      name: 'hall_merit_entries' | 'hall_merit_private',
      row: Json
    ) => {
      const table: Table = SCHEMA[name]
      const columns = Object.keys(row).filter((c) => row[c] !== undefined)
      const unknown = columns.find((c) => !(c in table.columns))
      if (unknown)
        throw new ConnectorError(
          'missing_column',
          `${name} has no column "${unknown}"`
        )
      statements.push({
        sql: `INSERT INTO ${name} (${columns.map(quote).join(', ')}) VALUES (${columns.map(() => '?').join(', ')})`,
        params: columns.map((c) => toSql(c, table.columns[c], row[c]))
      })
    }
    for (const row of extras.merit.entries as readonly Json[])
      insert('hall_merit_entries', row)
    for (const row of extras.merit.hidden as readonly Json[])
      insert('hall_merit_private', row)
  }
  if (extras.settings) {
    statements.push({
      sql: `INSERT INTO family_settings (id, introduction, kinship_terms) VALUES (1, ?, ?)
        ON CONFLICT (id) DO UPDATE SET introduction = excluded.introduction, kinship_terms = excluded.kinship_terms`,
      params: [
        toSql(
          'introduction',
          SCHEMA.family_settings.columns.introduction,
          extras.settings.introduction
        ),
        JSON.stringify(extras.settings.kinship_terms)
      ]
    })
  }
  return statements
}

// Postgres's trim() removes spaces only.
const trim = (value: string) => value.replace(/^ +| +$/g, '')
const text = (value: SqlValue | undefined) =>
  typeof value === 'string' ? value : ''
const unique = (values: string[]) => [...new Set(values)]

/**
 * The halls naming the merged member as head, caretaker or among the worshipped name the
 * kept one instead; among the worshipped the kept member stays once, the first entry. Each
 * hall must still be as read.
 */
function hallStatements(
  halls: Stored[],
  keep: string,
  drop: string
): SqlStatement[] {
  const statements: SqlStatement[] = []
  for (const hall of halls) {
    const moved = (id: SqlValue) => (id === drop ? keep : id)
    let worshipped = hall.worshipped
    let entries: unknown = null
    try {
      entries = JSON.parse(String(hall.worshipped))
    } catch {
      // Not a list the app wrote: left as it is.
    }
    const personOf = (entry: unknown) =>
      entry && typeof entry === 'object' && !Array.isArray(entry)
        ? (entry as Json).personId
        : undefined
    if (
      Array.isArray(entries) &&
      entries.some((entry) => personOf(entry) === drop)
    ) {
      let listed = false
      worshipped = JSON.stringify(
        entries.flatMap((entry: unknown) => {
          const id = personOf(entry)
          if (id !== keep && id !== drop) return [entry]
          if (listed) return []
          listed = true
          return [{ ...(entry as Json), personId: keep }]
        })
      )
    }
    const head = moved(hall.head_person_id)
    const keeper = moved(hall.keeper_person_id)
    if (
      head === hall.head_person_id &&
      keeper === hall.keeper_person_id &&
      worshipped === hall.worshipped
    )
      continue
    statements.push({
      sql: `UPDATE ancestral_halls SET head_person_id = ?, keeper_person_id = ?, worshipped = ?
        WHERE id = ? AND head_person_id IS ? AND keeper_person_id IS ? AND worshipped = ?`,
      params: [
        head,
        keeper,
        worshipped,
        hall.id,
        hall.head_person_id,
        hall.keeper_person_id,
        hall.worshipped
      ],
      changes: 1
    })
  }
  return statements
}

/** What the kept member's row becomes, and how many of its fields change. */
function mergedPerson(keep: Stored, drop: Stored) {
  const set: Stored = {}
  let filled = 0

  const keepName = text(keep.full_name).toLowerCase()
  const added: string[] = []
  if (text(drop.full_name).toLowerCase() !== keepName) {
    added.push(text(drop.full_name))
  }
  added.push(...text(drop.other_names).split(','))
  const names = unique(
    [
      ...text(keep.other_names).split(','),
      ...added.map(trim).filter((name) => name.toLowerCase() !== keepName)
    ]
      .map(trim)
      .filter(Boolean)
  )
  set.other_names = names.join(', ') || null
  if (set.other_names !== (keep.other_names ?? null)) filled += 1

  if (text(keep.note) === '') set.note = text(drop.note) || null
  else if (text(drop.note) === '') set.note = keep.note
  else set.note = `${text(keep.note)}\n${text(drop.note)}`
  if (set.note !== (keep.note ?? null)) filled += 1

  for (const name of FILLED_WHEN_NULL) {
    set[name] = keep[name] ?? drop[name] ?? null
    if (keep[name] === null && drop[name] !== null) filled += 1
  }
  set.burial_place = text(keep.burial_place) || text(drop.burial_place) || null
  if (text(keep.burial_place) === '' && text(drop.burial_place) !== '') {
    filled += 1
  }
  for (const name of ['is_deceased', 'is_in_law']) {
    set[name] = keep[name] || drop[name] ? 1 : 0
    if (!keep[name] && drop[name]) filled += 1
  }
  return { set, filled }
}

/**
 * A batch the rules of the database do not apply to (migrations/0002_enforce_rules.ts), as
 * the Postgres functions run outside them: the switch goes off and on again inside the
 * batch, so a batch that fails leaves the rules on.
 */
const outsideRules = (statements: SqlStatement[]): SqlStatement[] => [
  { sql: 'UPDATE database_rules SET enforced = 0 WHERE id = 1' },
  ...statements,
  { sql: 'UPDATE database_rules SET enforced = 1 WHERE id = 1' }
]

/** The procedures on a SQLite database, reached through `driver`. */
export function createLocalProcedures(driver: SqlDriver): Procedures {
  async function run(statements: SqlStatement[], conflict?: string) {
    try {
      await driver.batch(statements)
    } catch (error) {
      if (conflict && error instanceof BatchChangesError) {
        throw new ConnectorError('conflict', conflict, { cause: error })
      }
      throw toConnectorError(error)
    }
  }

  async function query(sql: string, params: SqlValue[]) {
    try {
      return await driver.query(sql, params)
    } catch (error) {
      throw toConnectorError(error)
    }
  }

  return {
    async updateGenerations(updates) {
      const invalid = (rest: string) =>
        refuse(`Invalid generation updates: ${rest}`)
      if (!Array.isArray(updates)) throw invalid('expected a JSON array.')
      if (updates.length === 0) return 0
      const items = updates as readonly Json[]
      if (
        items.some((item) => !isObject(item) || typeof item.id !== 'string')
      ) {
        throw invalid('every row needs an "id".')
      }
      const column = SCHEMA.persons.columns as Table['columns']
      const ids = items.map((item) => toSql('id', column.id, item.id))
      if (new Set(ids).size !== ids.length) {
        throw invalid('a member is listed twice.')
      }
      const statements = items.map((item, index): SqlStatement => {
        // A column changes only when its key is present, null included.
        const changed = ['generation', 'birth_order', 'is_in_law'].filter(
          (name) => name in item
        )
        return {
          sql: `UPDATE persons SET ${
            changed.length > 0
              ? changed.map((name) => `${quote(name)} = ?`).join(', ')
              : 'generation = generation'
          } WHERE id = ?`,
          params: [
            ...changed.map((name) => toSql(name, column[name], item[name])),
            ids[index]
          ],
          changes: 1
        }
      })
      await run(
        statements,
        `Some of the ${items.length} members were deleted meanwhile. Nothing was changed.`
      )
      return items.length
    },

    async restoreBackup(payload, extras = {}) {
      const sections = checkPayload(payload, 'restore')
      // Deleting the members takes their photo tags along. A backup without tags keeps
      // the tags stored now, for the members it restores.
      const given = (payload as unknown as Json).gallery_item_persons
      const keepsTags = given === undefined || given === null
      let tagCount: number
      if (keepsTags) {
        const [stored] = await query(
          'SELECT count(*) AS n FROM gallery_item_persons',
          []
        )
        tagCount = Number(stored.n)
      } else if (Array.isArray(given) && given.every(isObject)) {
        tagCount = given.length
      } else {
        throw refuse(
          'Invalid restore payload: "gallery_item_persons" must be an array.'
        )
      }
      if (tagCount > MAX_TAGS) {
        throw refuse('Invalid restore payload: too many rows.')
      }

      await run(
        outsideRules([
          ...(keepsTags ? setTagsAside : []),
          // Children first, because of the foreign keys.
          { sql: 'DELETE FROM custom_events' },
          { sql: 'DELETE FROM relationships' },
          { sql: 'DELETE FROM person_details_private' },
          { sql: 'DELETE FROM persons' },
          ...treeInserts(sections),
          ...(keepsTags ? putTagsBack : [tagInsert(given as Json[])]),
          ...extrasStatements(extras)
        ])
      )
      return { counts: countsOf(sections), extrasRestored: true }
    },

    async appendImport(payload) {
      const sections = checkPayload(payload, 'import')
      // Plain inserts: an id that exists already fails the batch instead of overwriting.
      await run(treeInserts(sections))
      return countsOf(sections)
    },

    async mergePersons(keepId, dropId): Promise<MergeSummary> {
      const id = SCHEMA.persons.columns.id
      const keep = toSql('keep_id', id, keepId)
      const drop = toSql('drop_id', id, dropId)
      if (keep === null || drop === null || keep === drop) {
        throw refuse('Merge needs two different members.')
      }

      const persons = await query('SELECT * FROM persons WHERE id IN (?, ?)', [
        keep,
        drop
      ])
      const keepRow = persons.find((row) => row.id === keep)
      const dropRow = persons.find((row) => row.id === drop)
      if (!keepRow) {
        throw new ConnectorError(
          'conflict',
          'The member to keep no longer exists.'
        )
      }
      if (!dropRow) {
        throw new ConnectorError(
          'conflict',
          'The member to merge no longer exists.'
        )
      }
      const links = await query(
        `SELECT id, type, person_a, person_b, divorced, divorce_year FROM relationships
         WHERE person_a IN (?, ?) OR person_b IN (?, ?)`,
        [keep, drop, keep, drop]
      )
      const details = await query(
        'SELECT * FROM person_details_private WHERE person_id IN (?, ?)',
        [keep, drop]
      )

      const halls = await query(
        'SELECT id, head_person_id, keeper_person_id, worshipped FROM ancestral_halls',
        []
      )

      // What the statements below must find, counted from what was just read.
      const both = (link: Stored) =>
        (link.person_a === keep && link.person_b === drop) ||
        (link.person_a === drop && link.person_b === keep)
      const pair = links.filter(both)
      const others = links.filter((link) => !both(link))
      const moving = others.filter(
        (link) => link.person_a === drop || link.person_b === drop
      )
      const sameAs = (link: Stored) => {
        const a = link.person_a === drop ? keep : link.person_a
        const b = link.person_b === drop ? keep : link.person_b
        return others.find(
          (kept) =>
            kept.type === link.type &&
            ((kept.person_a === a && kept.person_b === b) ||
              (link.type === 'marriage' &&
                kept.person_a === b &&
                kept.person_b === a))
        )
      }
      const duplicates = moving.filter(sameAs)
      const moved = moving.length - duplicates.length

      const now = new Date().toISOString()
      const statements: SqlStatement[] = [
        // 1. The relationship between the two would become a relationship with oneself.
        {
          sql: `DELETE FROM relationships
            WHERE (person_a = ? AND person_b = ?) OR (person_a = ? AND person_b = ?)`,
          params: [keep, drop, drop, keep],
          changes: pair.length
        },
        // 2. Relationships the kept member already has are removed instead of moved; a
        //    marriage also matches the other way round. A divorce recorded only on the
        //    removed marriage is kept on the other.
        ...duplicates
          .filter((link) => link.divorced === 1)
          .map((link) => ({
            sql: `UPDATE relationships
              SET divorced = 1, divorce_year = COALESCE(divorce_year, ?) WHERE id = ?`,
            params: [link.divorce_year, sameAs(link)!.id],
            changes: 1
          })),
        {
          sql: `DELETE FROM relationships AS r
            WHERE (r.person_a = ? OR r.person_b = ?)
              AND EXISTS (
                SELECT 1 FROM relationships k
                WHERE k.type = r.type
                  AND (
                    (k.person_a = CASE WHEN r.person_a = ? THEN ? ELSE r.person_a END
                     AND k.person_b = CASE WHEN r.person_b = ? THEN ? ELSE r.person_b END)
                    OR (r.type = 'marriage'
                        AND k.person_a = CASE WHEN r.person_b = ? THEN ? ELSE r.person_b END
                        AND k.person_b = CASE WHEN r.person_a = ? THEN ? ELSE r.person_a END)
                  )
              )`,
          params: [drop, drop, drop, keep, drop, keep, drop, keep, drop, keep],
          changes: duplicates.length
        },
        // 3. The remaining ones are re-pointed to the kept member.
        {
          sql: `UPDATE relationships
            SET person_a = CASE WHEN person_a = ? THEN ? ELSE person_a END,
                person_b = CASE WHEN person_b = ? THEN ? ELSE person_b END
            WHERE person_a = ? OR person_b = ?`,
          params: [drop, keep, drop, keep, drop, drop],
          changes: moved
        }
      ]

      // 4. Private details: the kept member's values win, its empty fields take the
      //    other's. A member without a row simply takes the other's row. The rows must
      //    still be as read, and a member read without a row must still have none: details
      //    are saved apart from the member, so the member's own row does not tell.
      const noDetails = (personId: SqlValue): SqlStatement => ({
        sql: 'DELETE FROM person_details_private WHERE person_id = ?',
        params: [personId],
        changes: 0
      })
      const keepDetails = details.find((row) => row.person_id === keep)
      const dropDetails = details.find((row) => row.person_id === drop)
      let detailsFilled = 0
      if (!dropDetails) {
        statements.push(noDetails(drop))
      } else if (!keepDetails) {
        statements.push(noDetails(keep), {
          sql: 'UPDATE person_details_private SET person_id = ?, updated_at = ? WHERE person_id = ? AND updated_at = ?',
          params: [keep, now, drop, dropDetails.updated_at],
          changes: 1
        })
      } else {
        detailsFilled = DETAIL_FIELDS.filter(
          (name) =>
            text(keepDetails[name]) === '' && text(dropDetails[name]) !== ''
        ).length
        statements.push(
          {
            sql: 'DELETE FROM person_details_private WHERE person_id = ? AND updated_at = ?',
            params: [drop, dropDetails.updated_at],
            changes: 1
          },
          {
            sql: `UPDATE person_details_private SET ${DETAIL_FIELDS.map((name) => `${name} = ?`).join(', ')}, updated_at = ? WHERE person_id = ? AND updated_at = ?`,
            params: [
              ...DETAIL_FIELDS.map(
                (name) => text(keepDetails[name]) || dropDetails[name]
              ),
              now,
              keep,
              keepDetails.updated_at
            ],
            changes: 1
          }
        )
      }

      // 5. Empty columns of the kept member take the other's values; a name that differs
      //    is remembered in other_names, notes are appended. Both rows must still be as read.
      const { set, filled } = mergedPerson(keepRow, dropRow)
      const columns = Object.keys(set)
      statements.push(
        {
          sql: `UPDATE persons SET ${columns.map((name) => `${quote(name)} = ?`).join(', ')}, updated_at = ? WHERE id = ? AND updated_at = ?`,
          params: [
            ...columns.map((name) => set[name]),
            now,
            keep,
            keepRow.updated_at
          ],
          changes: 1
        },
        // Photos the merged member is tagged in are tagged with the kept one.
        {
          sql: `INSERT OR IGNORE INTO gallery_item_persons (gallery_item_id, person_id)
            SELECT gallery_item_id, ? FROM gallery_item_persons WHERE person_id = ?`,
          params: [keep, drop]
        },
        // Halls that name the merged member name the kept one.
        ...hallStatements(halls, String(keep), String(drop)),
        // Contributions in the merit book given by the merged member are the kept one's.
        {
          sql: 'UPDATE hall_merit_entries SET person_id = ? WHERE person_id = ?',
          params: [keep, drop]
        },
        {
          sql: 'UPDATE hall_merit_private SET person_id = ? WHERE person_id = ?',
          params: [keep, drop]
        },
        // 6. The merged member leaves; the cascade clears the rest of its rows.
        {
          sql: 'DELETE FROM persons WHERE id = ? AND updated_at = ?',
          params: [drop, dropRow.updated_at],
          changes: 1
        }
      )

      await run(
        outsideRules(statements),
        'The two members changed while they were being merged. Nothing was changed.'
      )
      return {
        relationships_moved: moved,
        relationships_dropped: pair.length + duplicates.length,
        details_fields_filled: detailsFilled,
        person_fields_filled: filled
      }
    }
  }
}
