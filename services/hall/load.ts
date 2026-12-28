import { ConnectorError, type Connector, type Gateway } from '@/connectors'
import { personPickerFields } from '@/core/members/personColumns'
import type { GalleryItem, Person } from '@/core/types'
import { isUuid } from '@/core/uuid'
import {
  galleryRepository,
  hallsRepository,
  personsRepository
} from '@/repositories'
import {
  ceremonyEvents,
  emptyHallInput,
  HALL_PERSON_FIELDS,
  hallFromRow,
  OFFERING_BOOK_SIZE,
  offeringFromRow,
  type Hall,
  type HallInput,
  type HallPerson,
  type IncenseOffering,
  type MeritEntry
} from '@/utils/hall'

import { signGalleryRows } from '../gallery/items'
import { loadMeritBook } from './merit'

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

/**
 * The member's own prayers said with these offerings (the ones a hall's page shows), by
 * offering id. Asked for by offering, so prayers said at another hall never use up the
 * room. Never throws.
 */
export async function loadMyPrayers(
  gateway: Gateway,
  offeringIds: readonly string[]
): Promise<Map<string, string>> {
  const prayers = new Map<string, string>()
  if (offeringIds.length === 0) return prayers
  try {
    // The data source returns only the reader's own prayers.
    const rows = await hallsRepository(gateway).listPrayersOf(offeringIds)
    for (const row of rows) prayers.set(row.offering_id, row.prayer)
  } catch (error) {
    console.error('Failed to load prayers:', error)
  }
  return prayers
}

/** Adds the members the merit book names that still exist, so their names can link. */
async function addMeritPersons(
  gateway: Gateway,
  page: Pick<HallPage, 'merit' | 'persons'>
) {
  const ids = [
    ...new Set(
      page.merit.flatMap((entry) =>
        entry.personId && !page.persons.has(entry.personId)
          ? [entry.personId]
          : []
      )
    )
  ]
  try {
    for (let from = 0; from < ids.length; from += 100) {
      const rows = await personsRepository(gateway).listByIds(
        ids.slice(from, from + 100),
        HALL_PERSON_FIELDS
      )
      for (const row of rows) page.persons.set(row.id, row)
    }
  } catch (error) {
    console.error('Failed to load the members of the merit book:', error)
  }
}

/** A hall as the pickers name it. */
export type HallLink = Pick<Hall, 'id' | 'name'>

const toLink = ({ id, name }: Hall): HallLink => ({ id, name })

export interface HallPage {
  /**
   * The hall the page shows: the one asked for, or the first. None yet, or `status` says
   * why not.
   */
  hall: Hall | null
  /** Every hall, in the family's order: more than one and the page offers the choice. */
  halls: HallLink[]
  status: HallsResult['status']
  /** The members the hall points at that still exist, by id. */
  persons: Map<string, HallPerson>
  offerings: IncenseOffering[]
  /** The hall's photos that have an address. */
  photos: GalleryItem[]
  /** The reader's own prayers, by offering id. */
  prayers: Map<string, string>
  /** The hall's merit book, newest first; empty when the book is turned off. */
  merit: MeritEntry[]
  /** The merit book could not be read: `merit` is empty without the book being so. */
  meritUnreadable: boolean
  /** The member whose death anniversary brought the visitor here, when they exist. */
  visited: HallPerson | null
  /** When this was read: burn progress is counted from here on every screen. */
  loadedAt: number
}

/**
 * Everything the hall page shows. `visitedId`: the member whose death anniversary brought
 * the visitor here. `hallId`: the hall to show; without it, or when it is gone, the first.
 * Never rejects: each part that cannot be read is simply empty.
 */
export async function loadHallPage(
  connector: Pick<Connector, 'gateway' | 'files'>,
  visitedId: string | null = null,
  hallId: string | null = null
): Promise<HallPage> {
  const { gateway } = connector
  const { halls, status } = await loadHalls(gateway)
  const hall = halls.find((h) => h.id === hallId) ?? halls[0] ?? null
  const page: HallPage = {
    hall,
    halls: halls.map(toLink),
    status,
    persons: new Map(),
    offerings: [],
    photos: [],
    prayers: new Map(),
    merit: [],
    meritUnreadable: false,
    visited: null,
    loadedAt: Date.now()
  }
  if (!hall) return page

  const photos = async () => {
    try {
      const rows = await loadHallPhotoRows(gateway, hall.id)
      const items = await signGalleryRows(connector.files, rows)
      return items.filter((item) => item.image_url)
    } catch (error) {
      console.error('Cannot load hall photos:', error)
      return []
    }
  }
  const offerings = async () => {
    const shown = await loadOfferings(gateway, hall.id)
    const prayers = await loadMyPrayers(
      gateway,
      shown.map((offering) => offering.id)
    )
    return { shown, prayers }
  }
  let offered: Awaited<ReturnType<typeof offerings>>
  let book: MeritEntry[] | null
  ;[page.persons, offered, page.photos, book] = await Promise.all([
    loadHallPersons(gateway, hall),
    offerings(),
    photos(),
    hall.meritEnabled ? loadMeritBook(gateway, hall.id) : []
  ])
  page.merit = book ?? []
  page.meritUnreadable = book === null
  page.offerings = offered.shown
  page.prayers = offered.prayers
  await addMeritPersons(gateway, page)
  if (visitedId && isUuid(visitedId))
    page.visited =
      page.persons.get(visitedId) ?? (await loadHallPerson(gateway, visitedId))
  return page
}

/**
 * What the hall form opens with: the hall as stored and the members its pickers offer.
 * `which.id` names the hall, `which.isNew` asks for an empty one to add; neither is the
 * first hall, or an empty one when there is none yet. `missing` / `error`: the halls could
 * not be read, so there is nothing to edit; `gone`: the hall asked for does not exist. A
 * failed read of the members rejects. `which.photos` adds what a member's photo needs, for
 * pickers that get the addresses in one request (the app).
 */
export async function loadHallForEdit(
  gateway: Gateway,
  which: { id?: string | null; isNew?: boolean; photos?: boolean } = {}
): Promise<
  | { status: 'missing' | 'error' | 'gone' }
  | {
      status: 'ok'
      hall: HallInput
      isNew: boolean
      /** Every hall stored, in the family's order. */
      halls: HallLink[]
      persons: Person[]
    }
> {
  const { halls, status } = await loadHalls(gateway)
  if (status !== 'ok') return { status }
  const stored = which.isNew
    ? null
    : which.id
      ? halls.find((h) => h.id === which.id)
      : halls[0]
  if (which.id && !which.isNew && !stored) return { status: 'gone' }
  const persons = await personsRepository(gateway).listByBirthYear(
    personPickerFields(which.photos ?? false)
  )
  return {
    status,
    hall: stored ?? emptyHallInput(),
    isNew: !stored,
    halls: halls.map(toLink),
    // These columns are what the pickers read of a member.
    persons: persons as unknown as Person[]
  }
}
