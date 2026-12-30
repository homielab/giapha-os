import type { SupabaseClient } from '@supabase/supabase-js'

import type { RelationshipRow, Row } from '@/core'
import { PERSON_LIST_COLUMNS } from '@/core/members/personColumns'

import type { LinkedPerson, PersonLink, Queries } from '../types'
import { toConnectorError } from './errors'
import { fetchAllRows, fetchInChunks } from './fetchAll'

// The whole link, so a database without the newest columns (divorced) still answers; the
// member at the other end is embedded with the list columns only.
const LINK_COLUMNS = '*'
const linkColumns = (other: 'person_a' | 'person_b') =>
  `${LINK_COLUMNS}, target:persons!${other}(${PERSON_LIST_COLUMNS})`
const MARRIAGE_COLUMNS = `${LINK_COLUMNS}, person_a_data:persons!person_a(${PERSON_LIST_COLUMNS}), person_b_data:persons!person_b(${PERSON_LIST_COLUMNS})`

type LinkRow = RelationshipRow & { target: LinkedPerson }
type MarriageRow = RelationshipRow & {
  person_a_data: LinkedPerson | null
  person_b_data: LinkedPerson | null
}

// With a member, only the photos that member is tagged in: an inner join on the tag table,
// so the filter and the paging stay in one request.
const MEMBER_FILTER = 'member_filter'
// PostgREST answers 416 with this code when the offset is past the last row.
const PAST_THE_END = 'PGRST103'

type GalleryRow = Row<'gallery_items'> & { [MEMBER_FILTER]?: unknown }

const linkOf = (row: RelationshipRow) => ({
  id: row.id,
  type: row.type,
  note: row.note,
  created_at: row.created_at,
  ...(row.divorced === undefined
    ? {}
    : { divorced: row.divorced, divorce_year: row.divorce_year })
})

/** The named queries on Supabase: PostgREST embeds, as the signed-in user. */
export function createCloudQueries(client: SupabaseClient): Queries {
  const galleryItems = (
    columns: string,
    personId: string | undefined,
    head: boolean
  ) => {
    const options = { count: 'exact' as const, head }
    return personId
      ? client
          .from('gallery_items')
          .select(
            `${columns}, ${MEMBER_FILTER}:gallery_item_persons!inner(person_id)`,
            options
          )
          .eq(`${MEMBER_FILTER}.person_id`, personId)
      : client.from('gallery_items').select(columns, options)
  }

  return {
    async linksOfPerson(personId) {
      // The member can be at either end of a link, so both columns are asked.
      const side = (mine: 'person_a' | 'person_b') =>
        client
          .from('relationships')
          .select(linkColumns(mine === 'person_a' ? 'person_b' : 'person_a'))
          .eq(mine, personId)
          .overrideTypes<LinkRow[], { merge: false }>()
      const [asA, asB] = await Promise.all([side('person_a'), side('person_b')])
      const error = asA.error || asB.error
      if (error) throw toConnectorError(error)

      const links = (rows: LinkRow[] | null, at: 'a' | 'b'): PersonLink[] =>
        (rows ?? []).map((row) => ({
          ...linkOf(row),
          side: at,
          person: row.target
        }))
      return [...links(asA.data, 'a'), ...links(asB.data, 'b')]
    },

    async marriagesOf(personIds) {
      // Chunked so the .or() list stays within the URL limit, each chunk paged past the
      // response row cap. A marriage between two members in different chunks comes back
      // twice and is kept once.
      const { data, error } = await fetchInChunks([...personIds], (chunk) => {
        const ids = chunk.join(',')
        return fetchAllRows<MarriageRow>((from, to) =>
          client
            .from('relationships')
            .select(MARRIAGE_COLUMNS)
            .eq('type', 'marriage')
            .or(`person_a.in.(${ids}),person_b.in.(${ids})`)
            .order('id')
            .range(from, to)
            .overrideTypes<MarriageRow[], { merge: false }>()
        )
      })
      if (error) throw toConnectorError(error)

      const seen = new Set<string>()
      return data
        .filter((m) => !seen.has(m.id) && !!seen.add(m.id))
        .sort((x, y) => (x.id < y.id ? -1 : x.id > y.id ? 1 : 0))
        .map((row) => ({
          ...linkOf(row),
          person_a: row.person_a,
          person_b: row.person_b,
          spouse_a: row.person_a_data,
          spouse_b: row.person_b_data
        }))
    },

    async countChildLinks(parentIds) {
      if (parentIds.length === 0) return 0
      // Counted by the database, without downloading the rows.
      const { count, error } = await client
        .from('relationships')
        .select('id', { count: 'exact', head: true })
        .in('type', ['biological_child', 'adopted_child'])
        .in('person_a', [...parentIds])
      if (error) throw toConnectorError(error)
      return count ?? 0
    },

    async galleryPage({ limit, offset, personId }) {
      const { data, count, error } = await galleryItems('*', personId, false)
        .order('event_date', { ascending: false, nullsFirst: false })
        .order('created_at', { ascending: false })
        .order('id', { ascending: true })
        .range(offset, offset + limit - 1)
        .overrideTypes<GalleryRow[], { merge: false }>()

      if (error?.code === PAST_THE_END && offset > 0) {
        const all = await galleryItems('id', personId, true)
        if (all.error) throw toConnectorError(all.error)
        return { rows: [], total: all.count ?? 0 }
      }
      if (error) throw toConnectorError(error)

      const rows = (data ?? []).map((row) => {
        const item = { ...row }
        delete item[MEMBER_FILTER]
        return item as Row<'gallery_items'>
      })
      return { rows, total: count ?? rows.length }
    }
  }
}
