import { eq, isIn, notNull, or, type Gateway } from '@/connectors'
import type { NewRow, RelationshipRow } from '@/core'

type Column = keyof RelationshipRow
type Type = RelationshipRow['type']

// Ids per `in` filter: short enough for a request URL on Supabase.
const ID_CHUNK = 200

export const PARENT_CHILD_TYPES = [
  'biological_child',
  'adopted_child'
] as const satisfies readonly Type[]

/**
 * Queries on the links between members: marriages and parent–child (`person_a` is the
 * parent, `person_b` the child).
 */
export function relationshipsRepository(gateway: Gateway) {
  /** The links whose `column` is one of `ids`, of the given types, in chunks of ids. */
  async function linksOf<K extends Column>(
    column: 'person_a' | 'person_b',
    ids: readonly string[],
    columns: readonly K[] | undefined,
    types: readonly Type[]
  ) {
    const rows: Pick<RelationshipRow, K>[] = []
    for (let i = 0; i < ids.length; i += ID_CHUNK) {
      rows.push(
        ...(await gateway.select('relationships', {
          columns,
          where: [isIn(column, ids.slice(i, i + ID_CHUNK)), isIn('type', types)]
        }))
      )
    }
    return rows
  }

  return {
    /** Every link, or only those of one type, in a stable order (by id). */
    list<K extends Column = Column>(
      columns?: readonly K[],
      filter: { type?: Type } = {}
    ) {
      return gateway.select('relationships', {
        columns,
        where: filter.type ? [eq('type', filter.type)] : []
      })
    },

    /**
     * Every link, oldest first: the order children and spouses were added in, which the tree
     * falls back on when birth order and birth year are unknown.
     */
    listByCreation<K extends Column = Column>(columns?: readonly K[]) {
      return gateway.select('relationships', {
        columns,
        orderBy: [{ column: 'created_at', nulls: 'last' }]
      })
    },

    /** Every parent–child link (biological and adopted). */
    listParentChild<K extends Column = Column>(columns?: readonly K[]) {
      return gateway.select('relationships', {
        columns,
        where: [isIn('type', PARENT_CHILD_TYPES)]
      })
    },

    /** The links from these parents to their children. */
    listChildLinks<K extends Column = Column>(
      parentIds: readonly string[],
      columns?: readonly K[],
      types: readonly Type[] = PARENT_CHILD_TYPES
    ) {
      return linksOf('person_a', parentIds, columns, types)
    },

    /** The links from these children to their parents. */
    listParentLinks<K extends Column = Column>(
      childIds: readonly string[],
      columns?: readonly K[],
      types: readonly Type[] = PARENT_CHILD_TYPES
    ) {
      return linksOf('person_b', childIds, columns, types)
    },

    /** The links whose two ends are both among `ids`. */
    listBetween<K extends Column = Column>(
      ids: readonly string[],
      columns?: readonly K[]
    ) {
      return gateway.select('relationships', {
        columns,
        where: [isIn('person_a', ids), isIn('person_b', ids)]
      })
    },

    /** The links with at least one end among `ids` (a few ids). */
    listOf<K extends Column = Column>(
      ids: readonly string[],
      columns?: readonly K[]
    ) {
      return gateway.select('relationships', {
        columns,
        where: [or(isIn('person_a', ids), isIn('person_b', ids))]
      })
    },

    /** True when the member is part of at least one link. */
    async existsFor(personId: string) {
      const rows = await gateway.select('relationships', {
        columns: ['id'],
        where: [or(eq('person_a', personId), eq('person_b', personId))],
        limit: 1
      })
      return rows.length > 0
    },

    /** Adds the links, all or none. */
    create(rows: readonly NewRow<'relationships'>[]) {
      return gateway.insert('relationships', rows)
    },

    /** Records the divorce of a marriage, or takes it back; false when no row changed. */
    async setDivorce(
      id: string,
      divorce: Pick<RelationshipRow, 'divorced' | 'divorce_year'>
    ) {
      const rows = await gateway.update('relationships', divorce, [
        eq('id', id),
        eq('type', 'marriage')
      ])
      return rows.length > 0
    },

    /** Deletes every link. */
    async removeAll() {
      await gateway.remove('relationships', [notNull('id')])
    },

    /** Deletes one link; false when no row was deleted. */
    async remove(id: string) {
      const rows = await gateway.remove('relationships', [eq('id', id)])
      return rows.length > 0
    }
  }
}

export type RelationshipsRepository = ReturnType<typeof relationshipsRepository>
