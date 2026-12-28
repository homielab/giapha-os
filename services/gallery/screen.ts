import type { Connector, Gateway } from '@/connectors'
import type { GalleryPage } from '@/core/gallery/gallery'
import { personPickerFields } from '@/core/members/personColumns'
import type { Person } from '@/core/types'
import { personsRepository } from '@/repositories'

import { loadHalls } from '../hall/load'
import { loadGalleryPage } from './items'
import { attachGalleryTags } from './tags'

/**
 * One page of the gallery screen: the photos with their addresses and the members tagged
 * in them. Rejects with `GallerySigningError` when no address could be made at all.
 */
export async function loadGalleryScreen(
  connector: Pick<Connector, 'gateway' | 'queries' | 'files'>,
  page: number,
  memberId: string | null
): Promise<GalleryPage> {
  const gallery = await loadGalleryPage(connector, page, memberId)
  return {
    ...gallery,
    items: await attachGalleryTags(connector.gateway, gallery.items)
  }
}

/**
 * What the gallery's pickers offer: every member by name (the filter, the tags) and the
 * ancestral halls a photo can be marked as showing, in the family's order. `photos` adds
 * what a member's photo needs; ask for it only where the pickers get the addresses in one
 * request (the app), not where each photo shown would be a request to `/api/avatar`.
 */
export async function loadGalleryPickers(
  gateway: Gateway,
  { photos = false }: { photos?: boolean } = {}
) {
  const [persons, { halls }] = await Promise.all([
    personsRepository(gateway).listByName(personPickerFields(photos)),
    loadHalls(gateway)
  ])
  return {
    // These columns are what the pickers read of a member.
    persons: persons as unknown as Person[],
    halls: halls.map(({ id, name }) => ({ id, name }))
  }
}
