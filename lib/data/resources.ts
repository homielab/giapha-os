import { loadEventSources } from '@/services/events'
import {
  loadFamilyStats,
  loadFamilyTree,
  loadKinshipSources,
  loadLineageBook
} from '@/services/family'
import { loadMemberDetail } from '@/services/members'

import type { Resource } from './cache'

// What the screens load in the browser. One constant per resource: `useData` tells them
// apart by `key` and reloads them when one of `tables` is written.

type Loaded<T extends (...args: never[]) => unknown> = Awaited<ReturnType<T>>

/** Members with a birthday or a death anniversary, the family's events and the halls. */
export const eventSources: Resource<Loaded<typeof loadEventSources>> = {
  key: 'eventSources',
  tables: ['persons', 'custom_events', 'ancestral_halls'],
  load: (connector) => loadEventSources(connector.gateway)
}

/** Everyone, their links and their avatars: the tree, the list, the lineage tools. */
export const familyTree: Resource<Loaded<typeof loadFamilyTree>> = {
  key: 'familyTree',
  tables: ['persons', 'relationships'],
  load: loadFamilyTree
}

/** The numbers of the statistics page. */
export const familyStats: Resource<Loaded<typeof loadFamilyStats>> = {
  key: 'familyStats',
  tables: ['persons', 'relationships'],
  load: (connector) => loadFamilyStats(connector.gateway)
}

/** Members, links and the family's own terms, for the kinship finder. */
export const kinshipSources: Resource<Loaded<typeof loadKinshipSources>> = {
  key: 'kinshipSources',
  tables: ['persons', 'relationships', 'family_settings'],
  load: loadKinshipSources
}

/** The family book and its introduction. */
export const lineageBook: Resource<Loaded<typeof loadLineageBook>> = {
  key: 'lineageBook',
  tables: ['persons', 'relationships', 'family_settings'],
  load: (connector) => loadLineageBook(connector.gateway)
}

/**
 * One member's page; `null` when there is no such member. A resource per member: keep the
 * returned object between renders (`useMemo`).
 */
export function memberDetail(
  id: string,
  withPrivate: boolean
): Resource<Loaded<typeof loadMemberDetail>> {
  return {
    key: `memberDetail:${id}:${withPrivate ? 'private' : 'public'}`,
    tables: [
      'persons',
      'person_details_private',
      'gallery_items',
      'gallery_item_persons'
    ],
    load: (connector) => loadMemberDetail(connector, id, { withPrivate })
  }
}
