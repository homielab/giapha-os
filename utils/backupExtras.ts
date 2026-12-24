import { MAX_INTRODUCTION } from '@/utils/familySettings'
import { parseHallInput } from '@/utils/hall/parse'
import { hallFromRow } from '@/utils/hall/read'
import type { HallRow } from '@/utils/hall/types'
import {
  parseKinshipTerms,
  type KinshipTermMap
} from '@/utils/kinshipCustomTerms'
import { isUuid } from '@/utils/uuid'

// What a JSON backup holds besides the tree since version 7: the ancestral
// halls and the family settings. Incense offerings belong to user accounts,
// like the accounts themselves they are not in a backup.

export type HallExport = HallRow & { id: string; sort_order: number }

export interface FamilySettingsExport {
  introduction: string
  kinship_terms: KinshipTermMap
}

export interface BackupExtras {
  /** Missing when the database had no hall table (= keep the halls there are). */
  ancestral_halls?: HallExport[]
  /** Missing when the database had no settings table (= keep the settings). */
  family_settings?: FamilySettingsExport
}

export const MAX_HALLS = 20

/** A stored or imported hall row as an export row; null when it is not a hall. */
export function toHallExport(value: unknown): HallExport | null {
  if (!value || typeof value !== 'object') return null
  const row = value as Record<string, unknown>
  if (typeof row.id !== 'string' || !isUuid(row.id)) return null
  // Through the form's own checks: an edited file cannot bring in more than
  // the form would accept.
  const parsed = parseHallInput(hallFromRow(row))
  if ('error' in parsed) return null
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
  const settings = payload.family_settings
  return settings === undefined || toSettingsExport(settings) !== null
}
