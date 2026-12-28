import { solarToLunar } from '@/core/lunar/lunarCalendar'

import type { BookMember, LineageBookPerson } from './lineageBook'

/** What the family book reads off one member, and the surname of its title. */

/**
 * Whether the stored lunar death date is in a leap month: read off the solar
 * date, and only when both give the same lunar day and month (the database
 * does not store the flag).
 */
export function isStoredLunarLeap(
  person: Pick<
    LineageBookPerson,
    | 'death_year'
    | 'death_month'
    | 'death_day'
    | 'death_lunar_month'
    | 'death_lunar_day'
  >
): boolean {
  if (!person.death_year || !person.death_month || !person.death_day)
    return false
  const solar = solarToLunar(
    person.death_year,
    person.death_month,
    person.death_day
  )
  return (
    solar?.leap === true &&
    solar.month === person.death_lunar_month &&
    solar.day === person.death_lunar_day
  )
}

/**
 * The lunar death date shown in the book: the stored death_lunar_* wins;
 * otherwise it is derived from a complete solar death date (year, month and
 * day). A year alone gives null, so no day is made up. The leap flag is derived
 * from the solar date and only kept when its lunar day and month match the
 * stored ones (the database does not store it), like the events list.
 */
export function deathLunarDate(
  person: LineageBookPerson
): BookMember['deathLunar'] {
  if (!person.is_deceased) return null
  const solar =
    person.death_year && person.death_month && person.death_day
      ? solarToLunar(person.death_year, person.death_month, person.death_day)
      : null
  if (person.death_lunar_month != null && person.death_lunar_day != null) {
    return {
      day: person.death_lunar_day,
      month: person.death_lunar_month,
      year: person.death_lunar_year,
      leap: isStoredLunarLeap(person)
    }
  }
  if (solar) return { ...solar, leap: solar.leap === true }
  return null
}

/** The burial place shown in the book, trimmed; null for the living. */
export function burialPlaceOf(person: LineageBookPerson): string | null {
  if (!person.is_deceased) return null
  return person.burial_place?.trim() || null
}

/**
 * The most common first token of the blood members' names (in-laws skipped,
 * NFC-normalised), used as the book title. A tie goes to the surname of the
 * earliest generation; a single bearer or an unresolved tie gives null (the
 * page falls back to a plain title).
 */
export function mostCommonSurname(persons: LineageBookPerson[]): string | null {
  const counts = new Map<string, number>()
  const surnameOf = (person: LineageBookPerson) =>
    person.full_name.normalize('NFC').trim().split(/\s+/)[0] || null
  const blood = persons.filter((person) => !person.is_in_law)
  for (const person of blood) {
    const first = surnameOf(person)
    if (!first) continue
    counts.set(first, (counts.get(first) ?? 0) + 1)
  }
  let bestCount = 0
  for (const count of counts.values()) bestCount = Math.max(bestCount, count)
  if (bestCount < 2) return null
  const leaders = [...counts].filter(([, c]) => c === bestCount).map(([n]) => n)
  if (leaders.length === 1) return leaders[0]
  // Tie: the surnames in the earliest generation that has any of them win;
  // still tied (or no generation known) → the first by name.
  let candidates = leaders
  const ranked = blood
    .filter((person) => person.generation != null)
    .sort((a, b) => (a.generation as number) - (b.generation as number))
  for (const person of ranked) {
    const first = surnameOf(person)
    if (first && leaders.includes(first)) {
      const sameGen = ranked.filter((p) => p.generation === person.generation)
      candidates = leaders.filter((n) =>
        sameGen.some((p) => surnameOf(p) === n)
      )
      break
    }
  }
  return [...candidates].sort((a, b) => a.localeCompare(b, 'vi'))[0]
}

/** "1890", "15/3" or "15/3/1890" — null when even the year is missing. */
export function formatSolarDate(
  year: number | null,
  month: number | null,
  day: number | null
): string | null {
  if (year == null) return null
  if (month == null || day == null) return `${year}`
  return `${day}/${month}/${year}`
}
