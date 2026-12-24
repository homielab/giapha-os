import type { SupabaseClient } from '@supabase/supabase-js'

import { MAX_INTRODUCTION } from '@/utils/familySettings'
import { parseHallInput } from '@/utils/hall/parse'
import { hallFromRow } from '@/utils/hall/read'
import { HALLS_TABLE } from '@/utils/hall/tables'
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

function toSettingsExport(value: unknown): FamilySettingsExport | null {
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

/**
 * Halls and settings for a backup. A table that cannot be read (a database
 * not upgraded yet) leaves its key out; it never fails the export.
 */
export async function loadBackupExtras(
  supabase: SupabaseClient
): Promise<BackupExtras> {
  const extras: BackupExtras = {}
  const halls = await supabase
    .from(HALLS_TABLE)
    .select('*')
    .order('sort_order')
    .order('id')
  if (halls.error) console.error('Halls not exported:', halls.error.message)
  else
    extras.ancestral_halls = (halls.data ?? []).flatMap((row) => {
      const hall = toHallExport(row)
      return hall ? [hall] : []
    })

  const settings = await supabase
    .from('family_settings')
    .select('introduction, kinship_terms')
    .eq('id', 1)
    .maybeSingle()
  if (settings.error)
    console.error('Family settings not exported:', settings.error.message)
  else {
    const row = toSettingsExport(settings.data)
    if (row) extras.family_settings = row
  }
  return extras
}

/**
 * Puts back the halls and settings of a backup, after the tree itself was
 * restored. With `ancestral_halls` in the file the halls become exactly
 * those (a hall that keeps its id keeps its incense offerings); without the
 * key they are left alone. Returns false when something was not restored.
 */
export async function restoreBackupExtras(
  supabase: SupabaseClient,
  payload: Record<string, unknown>
): Promise<boolean> {
  let ok = true
  const fail = (what: string, error: { message: string } | null) => {
    console.error(`${what} not restored:`, error?.message ?? 'no row changed')
    ok = false
  }

  if (Array.isArray(payload.ancestral_halls)) {
    const halls = payload.ancestral_halls.flatMap((hall) => {
      const row = toHallExport(hall)
      return row ? [row] : []
    })
    if (halls.length > 0) {
      const { data, error } = await supabase
        .from(HALLS_TABLE)
        .upsert(halls, { onConflict: 'id' })
        .select('id')
      if (error || data?.length !== halls.length) fail('Halls', error)
    }
    if (ok) {
      const stale = supabase.from(HALLS_TABLE).delete()
      const { error } = await (halls.length > 0
        ? stale.not('id', 'in', `(${halls.map((hall) => hall.id).join(',')})`)
        : stale.not('id', 'is', null))
      if (error) fail('Removed halls', error)
    }
  }

  const settings =
    payload.family_settings === undefined
      ? null
      : toSettingsExport(payload.family_settings)
  if (settings) {
    const { data, error } = await supabase
      .from('family_settings')
      .update(settings)
      .eq('id', 1)
      .select('id')
    if (error || !data?.length) fail('Family settings', error)
  }
  return ok
}
