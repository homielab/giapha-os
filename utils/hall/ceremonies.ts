import { lunarToSolar } from '@/core/lunar/lunarCalendar'
import type { CustomEventRecord } from '@/utils/eventHelpers'

import type { Hall, HallCeremony } from './types'

/**
 * Ceremonies of a hall join the family's events as yearly custom events with
 * this prefix on their id. They are edited with the hall, not on the events
 * page.
 */
export const HALL_EVENT_PREFIX = 'hall-'

export function isHallEventId(id: string | null | undefined): boolean {
  return typeof id === 'string' && id.startsWith(HALL_EVENT_PREFIX)
}

const pad2 = (n: number) => String(n).padStart(2, '0')

/** Years tried for the first occurrence: one of them has a 30-day month. */
const ANCHOR_YEARS = Array.from({ length: 12 }, (_, i) => 2000 + i)

/**
 * A past `YYYY-MM-DD` whose solar (or lunar) day and month are the
 * ceremony's, for the yearly recurrence to start from. Null when the lunar
 * day never exists.
 */
export function ceremonyAnchor(
  ceremony: Pick<HallCeremony, 'calendar' | 'month' | 'day'>
): string | null {
  const { calendar, month, day } = ceremony
  // 2000 is a leap year, so 29/2 has a date.
  if (calendar === 'solar') return `2000-${pad2(month)}-${pad2(day)}`
  for (const year of ANCHOR_YEARS) {
    const solar = lunarToSolar(year, month, day)
    if (solar) return `${solar.year}-${pad2(solar.month)}-${pad2(solar.day)}`
  }
  return null
}

/** The ceremonies of the halls as custom event records. */
export function ceremonyEvents(
  halls: Pick<Hall, 'name' | 'ceremonies'>[]
): CustomEventRecord[] {
  return halls.flatMap((hall) =>
    hall.ceremonies.flatMap((ceremony) => {
      const eventDate = ceremonyAnchor(ceremony)
      if (!eventDate) return []
      return [
        {
          id: `${HALL_EVENT_PREFIX}${ceremony.id}`,
          name: ceremony.name,
          content: ceremony.note || null,
          event_date: eventDate,
          location: hall.name,
          created_by: null,
          recurrence:
            ceremony.calendar === 'solar' ? 'yearly_solar' : 'yearly_lunar'
        } satisfies CustomEventRecord
      ]
    })
  )
}
