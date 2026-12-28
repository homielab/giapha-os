import type { FamilyEvent } from '@/utils/eventHelpers'

export interface EventMonthGroup<T> {
  /** `<year>-<month>`, unique in a sorted list. */
  key: string
  year: number
  /** 1 to 12. */
  month: number
  events: T[]
}

/**
 * Consecutive events of one solar month become one group. The order of the
 * list is kept: soonest first for what is coming, latest first for the past.
 */
export function groupEventsByMonth<
  T extends Pick<FamilyEvent, 'nextOccurrence'>
>(events: T[]): EventMonthGroup<T>[] {
  const groups: EventMonthGroup<T>[] = []
  for (const event of events) {
    const year = event.nextOccurrence.getFullYear()
    const month = event.nextOccurrence.getMonth() + 1
    const key = `${year}-${month}`
    const last = groups.at(-1)
    if (last?.key === key) last.events.push(event)
    else groups.push({ key, year, month, events: [event] })
  }
  return groups
}

/** "Tháng 1 năm 2027", "January 2027". */
export function monthHeading(
  year: number,
  month: number,
  locale: string
): string {
  const label = new Intl.DateTimeFormat(locale, {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC'
  }).format(new Date(Date.UTC(year, month - 1, 1)))
  return label.charAt(0).toUpperCase() + label.slice(1)
}
