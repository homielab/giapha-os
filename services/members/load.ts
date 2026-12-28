import type { Connector, Gateway } from '@/connectors'
import { withPrivateDetails } from '@/core/members/privateDetails'
import type { Person } from '@/core/types'
import { personsRepository, privateDetailsRepository } from '@/repositories'

import { loadMemberPhotos } from '../gallery/items'

/**
 * A member's page: the member, their private details when asked for (administrators) and
 * the photos they are tagged in. `null` when there is no such member the user can read.
 * A failed read of the member or the private details rejects; the photos never do.
 */
export async function loadMemberDetail(
  connector: Pick<Connector, 'gateway' | 'queries' | 'files'>,
  id: string,
  { withPrivate }: { withPrivate: boolean }
) {
  const [person, privateData, photos] = await Promise.all([
    personsRepository(connector.gateway).get(id),
    withPrivate ? privateDetailsRepository(connector.gateway).get(id) : null,
    loadMemberPhotos(connector, id)
  ])
  if (!person) return null
  return { person: person as Person, privateData, photos }
}

/**
 * The member as the edit form opens it, private details included when asked for
 * (administrators). `null` when there is no such member the user can read.
 */
export async function loadMemberForEdit(
  gateway: Gateway,
  id: string,
  { withPrivate }: { withPrivate: boolean }
): Promise<Person | null> {
  const [person, privateData] = await Promise.all([
    personsRepository(gateway).get(id),
    withPrivate ? privateDetailsRepository(gateway).get(id) : null
  ])
  if (!person) return null
  return withPrivateDetails(person as Person, privateData)
}
