import { ConnectorError, type Gateway } from '@/connectors'
import {
  galleryRepository,
  hallsRepository,
  personsRepository
} from '@/repositories'
import type { GalleryItem } from '@/types'
import {
  ceremonyEvents,
  HALL_PERSON_FIELDS,
  hallFromRow,
  OFFERING_BOOK_SIZE,
  offeringFromRow,
  type Hall,
  type HallPerson,
  type IncenseOffering
} from '@/utils/hall'

export interface HallsResult {
  halls: Hall[]
  /**
   * 'missing': the database has no hall table yet (older than the app);
   * 'error': the halls could not be read, so they must not be edited.
   */
  status: 'ok' | 'missing' | 'error'
}

/** Never throws: pages stay usable without the hall when this fails. */
export async function loadHalls(gateway: Gateway): Promise<HallsResult> {
  try {
    const rows = await hallsRepository(gateway).list()
    return { halls: rows.map(hallFromRow), status: 'ok' }
  } catch (error) {
    if (error instanceof ConnectorError && error.code === 'missing_table')
      return { halls: [], status: 'missing' }
    console.error('Failed to load halls:', error)
    return { halls: [], status: 'error' }
  }
}

/** The halls' yearly ceremonies as custom events, for the events views. */
export async function loadCeremonyEvents(gateway: Gateway) {
  return ceremonyEvents((await loadHalls(gateway)).halls)
}

/** Newest offerings of a hall. Never throws: none is a valid answer. */
export async function loadOfferings(
  gateway: Gateway,
  hallId: string
): Promise<IncenseOffering[]> {
  try {
    const rows = await hallsRepository(gateway).listOfferings(
      hallId,
      OFFERING_BOOK_SIZE
    )
    return rows.map(offeringFromRow)
  } catch (error) {
    console.error('Failed to load offerings:', error)
    return []
  }
}

/** The members a hall points at that still exist, by id. Never throws. */
export async function loadHallPersons(
  gateway: Gateway,
  hall: Pick<Hall, 'headPersonId' | 'keeperPersonId' | 'worshipped'>
): Promise<Map<string, HallPerson>> {
  const ids = [
    hall.headPersonId,
    hall.keeperPersonId,
    ...hall.worshipped.map((w) => w.personId)
  ].filter((id): id is string => !!id)
  const persons = new Map<string, HallPerson>()
  if (ids.length === 0) return persons
  try {
    const rows = await personsRepository(gateway).listByIds(
      [...new Set(ids)],
      HALL_PERSON_FIELDS
    )
    for (const row of rows) persons.set(row.id, row)
  } catch (error) {
    console.error('Failed to load hall members:', error)
  }
  return persons
}

/** One member as the hall shows them, or `null` (also when the read fails). */
export async function loadHallPerson(
  gateway: Gateway,
  id: string
): Promise<HallPerson | null> {
  try {
    return await personsRepository(gateway).get(id, HALL_PERSON_FIELDS)
  } catch {
    return null
  }
}

/** Photos of the hall shown on its page. */
export const HALL_PHOTOS_SHOWN = 24

/**
 * The newest gallery photos marked as the hall's, still unsigned. Never throws: a database
 * without the column shows no photos.
 */
export async function loadHallPhotoRows(
  gateway: Gateway,
  hallId: string
): Promise<GalleryItem[]> {
  try {
    return await galleryRepository(gateway).listOfHall(
      hallId,
      HALL_PHOTOS_SHOWN
    )
  } catch (error) {
    console.error('Cannot load hall photos:', error)
    return []
  }
}

/** The member's own prayers, by offering id. Never throws. */
export async function loadMyPrayers(
  gateway: Gateway
): Promise<Map<string, string>> {
  const prayers = new Map<string, string>()
  try {
    // The data source returns only the reader's own prayers.
    const rows = await hallsRepository(gateway).listPrayers(OFFERING_BOOK_SIZE)
    for (const row of rows) prayers.set(row.offering_id, row.prayer)
  } catch (error) {
    console.error('Failed to load prayers:', error)
  }
  return prayers
}
