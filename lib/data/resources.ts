import { loadEventSources } from '@/services/events'
import {
  loadFamilyStats,
  loadFamilyTree,
  loadKinshipSources,
  loadLineageBook
} from '@/services/family'
import { loadGalleryPickers, loadGalleryScreen } from '@/services/gallery'
import { loadHallPage } from '@/services/hall'
import { loadMemberDetail } from '@/services/members'
import { loadFamilySettings } from '@/services/settings'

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

/** The text about the family and the family's own terms. */
export const familySettings: Resource<Loaded<typeof loadFamilySettings>> = {
  key: 'familySettings',
  tables: ['family_settings'],
  load: (connector) => loadFamilySettings(connector.gateway)
}

type GalleryPickers = Resource<Loaded<typeof loadGalleryPickers>>

const galleryPickersPlain: GalleryPickers = {
  key: 'galleryPickers',
  tables: ['persons', 'ancestral_halls'],
  load: (connector) => loadGalleryPickers(connector.gateway)
}

const galleryPickersWithPhotos: GalleryPickers = {
  key: 'galleryPickers:photos',
  tables: ['persons', 'ancestral_halls'],
  load: (connector) => loadGalleryPickers(connector.gateway, { photos: true })
}

/**
 * The members and the halls the gallery's pickers offer. With the members' photos where
 * there is no `/api/avatar` (`useAvatarRoute()` is false): there the pickers ask for the
 * addresses of their list in one request. The same object on every call.
 */
export const galleryPickers = (avatarRoute: boolean): GalleryPickers =>
  avatarRoute ? galleryPickersPlain : galleryPickersWithPhotos

/**
 * One page of the gallery, of everyone or of one member. Loading it again signs the
 * addresses of its images again. Keep the returned object between renders (`useMemo`).
 */
export function galleryPage(
  page: number,
  memberId: string | null
): Resource<Loaded<typeof loadGalleryScreen>> {
  return {
    key: `galleryPage:${page}:${memberId ?? ''}`,
    tables: ['gallery_items', 'gallery_item_persons'],
    load: (connector) => loadGalleryScreen(connector, page, memberId)
  }
}

/**
 * The ancestral hall page; `visitedId` is the member whose death anniversary brought the
 * visitor, `hallId` the hall to show (none: the first). Keep the returned object between
 * renders (`useMemo`).
 */
export function hallPage(
  visitedId: string | null,
  hallId: string | null = null
): Resource<Loaded<typeof loadHallPage>> {
  return {
    key: `hallPage:${hallId ?? ''}:${visitedId ?? ''}`,
    tables: [
      'ancestral_halls',
      'hall_incense_offerings',
      'hall_incense_prayers',
      'hall_merit_entries',
      'hall_merit_private',
      'gallery_items',
      'persons'
    ],
    load: (connector) => loadHallPage(connector, visitedId, hallId)
  }
}
