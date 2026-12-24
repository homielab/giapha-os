import type { Translate } from '@/utils/dateHelpers'
import {
  computeEvents,
  formatLunarDateLabel,
  type FamilyEvent
} from '@/utils/eventHelpers'

import { ceremonyEvents, HALL_EVENT_PREFIX } from './ceremonies'
import type { HallPerson } from './load'
import type { Hall, HallCeremony, HallWorshipped } from './types'

/** "1902–1975", "1902–", "–1975" or "" when neither year is known. */
export function yearsLabel(
  person: Pick<HallPerson, 'birth_year' | 'death_year'>
): string {
  const { birth_year: born, death_year: died } = person
  if (!born && !died) return ''
  return `${born ?? ''}–${died ?? ''}`
}

export interface WorshippedView {
  name: string
  title: string
  /** Years and generation of the member, when they have a profile. */
  details: string
  anniversary: string | null
  /** Null when the member no longer exists in the tree. */
  personId: string | null
  generation: number | null
}

/**
 * The people worshipped with what the tree knows about them. The name of a
 * member follows the tree; the stored name is for those without a profile.
 */
export function worshippedViews(
  worshipped: HallWorshipped[],
  persons: Map<string, HallPerson>,
  today: Date,
  t: Translate
): WorshippedView[] {
  const anniversaries = new Map<string, FamilyEvent>()
  for (const event of computeEvents([...persons.values()], [], today))
    if (
      event.type === 'death_anniversary' &&
      event.personId &&
      event.daysUntil >= 0
    )
      anniversaries.set(event.personId, event)

  return worshipped.map((item) => {
    const person = item.personId ? persons.get(item.personId) : undefined
    const event = person ? anniversaries.get(person.id) : undefined
    return {
      name: person?.full_name ?? item.name,
      title: item.title,
      details: person
        ? [
            yearsLabel(person),
            person.generation
              ? t('hallGeneration', { generation: person.generation })
              : ''
          ]
            .filter(Boolean)
            .join(' · ')
        : '',
      anniversary: event
        ? t('hallAnniversary', { date: formatLunarDateLabel(event, t) })
        : null,
      personId: person?.id ?? null,
      generation: person?.generation ?? null
    }
  })
}

export interface CeremonyView {
  ceremony: HallCeremony
  /** Next time it is held, today included; null when the day never comes. */
  next: Date | null
  daysUntil: number | null
  lunar: { day: number; month: number; leap: boolean } | null
}

/** The hall's ceremonies with their next date, soonest first. */
export function ceremonyViews(
  hall: Pick<Hall, 'name' | 'ceremonies'>,
  today: Date
): CeremonyView[] {
  const upcoming = new Map<string, FamilyEvent>()
  for (const event of computeEvents([], ceremonyEvents([hall]), today))
    if (event.daysUntil >= 0 && event.personId)
      upcoming.set(event.personId.slice(HALL_EVENT_PREFIX.length), event)

  return hall.ceremonies
    .map((ceremony) => {
      const event = upcoming.get(ceremony.id)
      return {
        ceremony,
        next: event?.nextOccurrence ?? null,
        daysUntil: event?.daysUntil ?? null,
        lunar: event?.lunarLabel ?? null
      }
    })
    .sort(
      (a, b) =>
        (a.daysUntil ?? Number.MAX_SAFE_INTEGER) -
        (b.daysUntil ?? Number.MAX_SAFE_INTEGER)
    )
}
