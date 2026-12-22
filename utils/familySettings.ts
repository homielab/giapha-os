import type { SupabaseClient } from '@supabase/supabase-js'

import { parseKinshipTerms, type KinshipTermMap } from './kinshipCustomTerms'

export const MAX_INTRODUCTION = 20000

export interface FamilySettings {
  introduction: string
  kinshipTerms: KinshipTermMap
  /**
   * 'missing': the database has no settings table yet (migration not run);
   * 'error': the settings could not be read, so they must not be edited.
   */
  status: 'ok' | 'missing' | 'error'
}

/** Postgres and PostgREST codes for a table that does not exist. */
export function isMissingTable(error: { code?: string } | null): boolean {
  return error?.code === '42P01' || error?.code === 'PGRST205'
}

/** Never throws: pages stay usable with the defaults when this fails. */
export async function loadFamilySettings(
  supabase: SupabaseClient
): Promise<FamilySettings> {
  const { data, error } = await supabase
    .from('family_settings')
    .select('introduction, kinship_terms')
    .eq('id', 1)
    .maybeSingle()
  if (error || !data) {
    const missing = isMissingTable(error)
    if (error && !missing)
      console.error('Failed to load family settings:', error.message)
    return {
      introduction: '',
      kinshipTerms: {},
      status: missing ? 'missing' : 'error'
    }
  }
  return {
    introduction: data.introduction ?? '',
    kinshipTerms: parseKinshipTerms(data.kinship_terms),
    status: 'ok'
  }
}
