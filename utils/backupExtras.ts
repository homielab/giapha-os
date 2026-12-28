import {
  parseKinshipTerms,
  type KinshipTermMap
} from '@/core/kinship/kinshipCustomTerms'
import { isUuid } from '@/core/uuid'
import { MAX_INTRODUCTION } from '@/utils/familySettings'
import { meritRows, parseMeritEntry, type MeritEntry } from '@/utils/hall/merit'
import { parseHallInput } from '@/utils/hall/parse'
import { hallFromRow } from '@/utils/hall/read'
import type { HallRow } from '@/utils/hall/types'

// What a JSON backup holds besides the tree since version 7: the ancestral
// halls and the family settings, and since version 9 the halls' merit books.
// Incense offerings belong to user accounts, like the accounts themselves
// they are not in a backup.

export type HallExport = HallRow & { id: string; sort_order: number }

export interface FamilySettingsExport {
  introduction: string
  kinship_terms: KinshipTermMap
}

/**
 * A contribution of a merit book. `contributor_name` and `person_id` are the real ones
 * even when the entry is anonymous: a backup is made by an administrator.
 */
export interface MeritExport {
  id: string
  hall_id: string
  contributor_name: string
  person_id: string | null
  anonymous: boolean
  amount: number
  contributed_on: string
  purpose: string
  note: string
}

export interface BackupExtras {
  /** Missing when the database had no hall table (= keep the halls there are). */
  ancestral_halls?: HallExport[]
  /** Missing when the database had no settings table (= keep the settings). */
  family_settings?: FamilySettingsExport
  /** Missing when the database had no merit book (= keep the entries there are). */
  hall_merit_entries?: MeritExport[]
}

export const MAX_HALLS = 20
export const MAX_MERIT_ENTRIES = 20000

/** An entry of a merit book as an export row. */
export function meritToExport(entry: MeritEntry): MeritExport {
  return {
    id: entry.id,
    hall_id: entry.hallId,
    contributor_name: entry.name,
    person_id: entry.personId,
    anonymous: entry.anonymous,
    amount: entry.amount,
    contributed_on: entry.day,
    purpose: entry.purpose,
    note: entry.note
  }
}

/** An imported merit entry as an export row; null when it is not one. */
export function toMeritExport(value: unknown): MeritExport | null {
  if (!value || typeof value !== 'object') return null
  const row = value as Record<string, unknown>
  if (typeof row.id !== 'string' || !isUuid(row.id)) return null
  if (typeof row.hall_id !== 'string' || !isUuid(row.hall_id)) return null
  // Through the form's own checks, like a hall.
  const parsed = parseMeritEntry({
    hallId: row.hall_id,
    name: row.contributor_name,
    personId: row.person_id,
    anonymous: row.anonymous,
    amount: row.amount,
    day: row.contributed_on,
    purpose: row.purpose,
    note: row.note
  })
  if ('error' in parsed) return null
  return meritToExport({ id: row.id, ...parsed.entry })
}

/**
 * The rows the entries of a file are stored as: what members read, and who gave the
 * anonymous ones.
 */
export function meritStoredRows(entries: readonly MeritExport[]) {
  const stored = entries.map((entry) => {
    const rows = meritRows({
      hallId: entry.hall_id,
      name: entry.contributor_name,
      personId: entry.person_id,
      anonymous: entry.anonymous,
      amount: entry.amount,
      day: entry.contributed_on,
      purpose: entry.purpose,
      note: entry.note
    })
    return { id: entry.id, ...rows }
  })
  return {
    entries: stored.map(({ id, entry }) => ({ id, ...entry })),
    hidden: stored.flatMap(({ id, hidden }) =>
      hidden ? [{ entry_id: id, ...hidden }] : []
    )
  }
}

/** A stored or imported hall row as an export row; null when it is not a hall. */
export function toHallExport(value: unknown): HallExport | null {
  if (!value || typeof value !== 'object') return null
  const row = value as Record<string, unknown>
  if (typeof row.id !== 'string' || !isUuid(row.id)) return null
  // Through the form's own checks: an edited file cannot bring in more than
  // the form would accept.
  const parsed = parseHallInput(hallFromRow(row))
  if ('error' in parsed) return null
  // A row from before the merit book says nothing about it.
  if (row.merit_enabled === undefined && row.merit_account === undefined) {
    delete parsed.row.merit_enabled
    delete parsed.row.merit_account
  }
  return {
    id: row.id,
    ...parsed.row,
    sort_order: Number.isInteger(row.sort_order)
      ? (row.sort_order as number)
      : 0
  }
}

/** A stored or imported settings row as an export row; null when it is not one. */
export function toSettingsExport(value: unknown): FamilySettingsExport | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const row = value as Record<string, unknown>
  const introduction = row.introduction ?? ''
  if (
    typeof introduction !== 'string' ||
    introduction.length > MAX_INTRODUCTION
  )
    return null
  return { introduction, kinship_terms: parseKinshipTerms(row.kinship_terms) }
}

/** True when the halls and settings of an import file can be restored. */
export function areValidExtras(payload: Record<string, unknown>): boolean {
  const halls = payload.ancestral_halls
  if (halls !== undefined) {
    if (!Array.isArray(halls) || halls.length > MAX_HALLS) return false
    const ids = new Set<string>()
    for (const hall of halls) {
      const row = toHallExport(hall)
      if (!row || ids.has(row.id)) return false
      ids.add(row.id)
    }
  }
  const merit = payload.hall_merit_entries
  if (merit !== undefined) {
    if (!Array.isArray(merit) || merit.length > MAX_MERIT_ENTRIES) return false
    // An entry belongs to a hall of the same file.
    const hallIds = new Set(
      (Array.isArray(halls) ? halls : []).map(
        (hall) => (hall as { id?: unknown })?.id
      )
    )
    const ids = new Set<string>()
    for (const entry of merit) {
      const row = toMeritExport(entry)
      if (!row || ids.has(row.id) || !hallIds.has(row.hall_id)) return false
      ids.add(row.id)
    }
  }
  const settings = payload.family_settings
  return settings === undefined || toSettingsExport(settings) !== null
}
