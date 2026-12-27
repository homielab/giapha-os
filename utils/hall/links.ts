import { HALL_EVENT_PREFIX } from './ceremonies'
import type { Hall } from './types'

const HALL_PATH = '/dashboard/hall'

/**
 * The page of a hall; without an id, the first hall. `visitedId`: the member whose death
 * anniversary brings the visitor there.
 */
export function hallHref(
  hallId?: string | null,
  visitedId?: string | null
): string {
  const query = new URLSearchParams()
  if (hallId) query.set('id', hallId)
  if (visitedId) query.set('gio', visitedId)
  const text = query.toString()
  return text ? `${HALL_PATH}?${text}` : HALL_PATH
}

/** The form of a hall; `'new'` adds one, no id edits the first (or creates it). */
export function hallEditHref(hallId?: string | null): string {
  if (hallId === 'new') return `${HALL_PATH}/edit?new=1`
  return hallId
    ? `${HALL_PATH}/edit?id=${encodeURIComponent(hallId)}`
    : `${HALL_PATH}/edit`
}

/**
 * Where a member's death anniversary is kept with incense: the first hall that worships
 * them, else the first hall; only halls with incense turned on. Null when there is none.
 */
export function hallForAnniversary<
  T extends Pick<Hall, 'incenseEnabled' | 'worshipped'>
>(halls: readonly T[], personId: string): T | null {
  const open = halls.filter((hall) => hall.incenseEnabled)
  return (
    open.find((hall) => hall.worshipped.some((w) => w.personId === personId)) ??
    open[0] ??
    null
  )
}

/** The hall a ceremony event (utils/hall/ceremonies.ts) belongs to, if it is one. */
export function hallOfCeremonyEvent<T extends Pick<Hall, 'ceremonies'>>(
  halls: readonly T[],
  eventId: string | null | undefined
): T | null {
  if (!eventId?.startsWith(HALL_EVENT_PREFIX)) return null
  const ceremonyId = eventId.slice(HALL_EVENT_PREFIX.length)
  return (
    halls.find((hall) => hall.ceremonies.some((c) => c.id === ceremonyId)) ??
    null
  )
}

/** `ids` with the one at `from` moved to `to`; unchanged when either is outside. */
export function movedHall<T>(ids: readonly T[], from: number, to: number): T[] {
  const next = [...ids]
  if (from < 0 || to < 0 || from >= next.length || to >= next.length)
    return next
  const [moved] = next.splice(from, 1)
  next.splice(to, 0, moved)
  return next
}
