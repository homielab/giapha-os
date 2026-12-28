import {
  fakeSupabase,
  type FakeCall,
  type FakeResult
} from '@/connectors/cloud/testing/fakeSupabase'
import { PERSON_LIST_FIELDS } from '@/core/members/personColumns'

import { createCloudQueries } from '../cloud/queries'
import { describeQueriesContract, type Family } from './queries'

// The named queries of connectors/cloud against a stand-in for PostgREST: it answers the
// requests they send (embeds, filters, order, range, counts) from the family's rows, the
// way PostgREST does. It proves the requests ask for the right thing; that Supabase answers
// them this way is checked by connectors/cloud/contract.test.ts on a real project before a release.

type Rows = Record<string, unknown>[]

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
const INVALID_UUID = {
  message: 'invalid input syntax for type uuid',
  code: '22P02'
}
const PAST_THE_END = {
  message: 'Requested range not satisfiable',
  code: 'PGRST103'
}

function postgrest(family: Family) {
  const person = (id: unknown) => {
    const row = family.persons.find((p) => p.id === id)
    if (!row) return null
    const defaults: Record<string, unknown> = {
      is_deceased: false,
      is_in_law: false,
      updated_at: '2024-01-01T00:00:00+00:00'
    }
    return Object.fromEntries(
      PERSON_LIST_FIELDS.map((field) => [
        field,
        (row as Record<string, unknown>)[field] ?? defaults[field] ?? null
      ])
    )
  }

  const filtered = (rows: Rows, call: FakeCall): Rows =>
    call.filters.reduce((left, [op, column, value]) => {
      if (op === 'eq') return left.filter((row) => row[column] === value)
      if (op === 'in') {
        return left.filter((row) => (value as unknown[]).includes(row[column]))
      }
      if (op === 'or') {
        // `person_a.in.(x,y),person_b.in.(x,y)`
        const branches = [...String(value).matchAll(/(\w+)\.in\.\(([^)]*)\)/g)]
        return left.filter((row) =>
          branches.some(([, name, ids]) =>
            ids.split(',').includes(String(row[name]))
          )
        )
      }
      throw new Error(`The stand-in does not know the filter "${op}"`)
    }, rows)

  // Empty values: last when ascending, first when descending, unless `nullsFirst` says so.
  const ordered = (rows: Rows, call: FakeCall): Rows =>
    [...rows].sort((x, y) => {
      for (const [column, options = {}] of call.order ?? []) {
        const ascending = options.ascending ?? true
        const nullsFirst = options.nullsFirst ?? !ascending
        const [a, b] = [x[column], y[column]]
        if (a === b) continue
        if (a === null || a === undefined) return nullsFirst ? -1 : 1
        if (b === null || b === undefined) return nullsFirst ? 1 : -1
        return (a < b ? -1 : 1) * (ascending ? 1 : -1)
      }
      return 0
    })

  const ids = (call: FakeCall): string[] =>
    call.filters.flatMap(([op, column, value]) =>
      op === 'or'
        ? [...String(value).matchAll(/\(([^)]*)\)/g)].flatMap((m) =>
            m[1].split(',')
          )
        : column === 'type'
          ? []
          : ([] as unknown[]).concat(value).map(String)
    )

  return (call: FakeCall): FakeResult => {
    if (call.op !== 'select') throw new Error(`Unexpected ${call.op}`)
    if (ids(call).some((id) => !UUID.test(id))) return { error: INVALID_UUID }
    const columns = call.columns ?? ''
    const head = call.selectOptions?.head === true

    if (call.table === 'relationships') {
      const rows = ordered(filtered(family.relationships as Rows, call), call)
      if (head) return { count: rows.length }
      const base = ({ id, type, note, created_at }: Rows[number]) => ({
        id,
        type,
        note: note ?? null,
        created_at
      })
      const target = /target:persons!(person_[ab])\(/.exec(columns)?.[1]
      if (target) {
        return {
          data: rows.map((row) => ({
            ...base(row),
            target: person(row[target])
          }))
        }
      }
      if (columns.includes('person_a_data:persons!person_a(')) {
        return {
          data: rows.map((row) => ({
            ...base(row),
            person_a: row.person_a,
            person_b: row.person_b,
            person_a_data: person(row.person_a),
            person_b_data: person(row.person_b)
          }))
        }
      }
    }

    if (call.table === 'gallery_items') {
      const inner = columns.includes(
        'member_filter:gallery_item_persons!inner(person_id)'
      )
      const member = call.filters.find(
        ([op, column]) => op === 'eq' && column === 'member_filter.person_id'
      )?.[2]
      if (inner !== (member !== undefined)) {
        throw new Error('The tag filter needs both the inner join and its eq')
      }
      const photos = (family.photos as Rows)
        .map((photo): Rows[number] => ({
          description: null,
          created_by: null,
          hall_id: null,
          ...photo
        }))
        .filter(
          (photo) =>
            !inner ||
            family.tags.some(
              (tag) =>
                tag.gallery_item_id === photo.id && tag.person_id === member
            )
        )
      const count = call.selectOptions?.count === 'exact' ? photos.length : null
      if (head) return { count }
      const offset = call.range?.[0] ?? 0
      if (offset > 0 && offset >= photos.length) return { error: PAST_THE_END }
      return {
        data: ordered(photos, call).map((photo) =>
          inner ? { ...photo, member_filter: [{ person_id: member }] } : photo
        ),
        count
      }
    }

    throw new Error(`The stand-in does not know this request on ${call.table}`)
  }
}

describeQueriesContract('cloud (Supabase requests)', async (family) => ({
  queries: createCloudQueries(fakeSupabase(postgrest(family)).client)
}))
