import type { Gateway } from '@/connectors'
import { customEventsRepository, personsRepository } from '@/repositories'
import { EVENT_PERSON_FIELDS } from '@/utils/eventPersons'

import { loadHalls } from '../hall/load'

/**
 * What the events views are computed from: the members with a birthday or a death
 * anniversary, the family's own events and the halls (their yearly ceremonies are events
 * too). A failed read of members or events rejects; the halls never do (`halls.status`).
 */
export async function loadEventSources(gateway: Gateway) {
  const [persons, customEvents, halls] = await Promise.all([
    personsRepository(gateway).listWithEventDates(EVENT_PERSON_FIELDS),
    customEventsRepository(gateway).list(),
    loadHalls(gateway)
  ])
  return { persons, customEvents, halls }
}
