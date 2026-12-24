import { eq, type Gateway } from '@/connectors'
import type { RelationshipRow } from '@/core'

type Column = keyof RelationshipRow

/** Queries on the links between members: marriages and parent–child. */
export function relationshipsRepository(gateway: Gateway) {
  return {
    /** Every link, or only those of one type, in a stable order (by id). */
    list<K extends Column = Column>(
      columns?: readonly K[],
      filter: { type?: RelationshipRow['type'] } = {}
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
    }
  }
}

export type RelationshipsRepository = ReturnType<typeof relationshipsRepository>
