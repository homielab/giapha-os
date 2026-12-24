import { ConnectorError, type Gateway } from '@/connectors'
import { familySettingsRepository } from '@/repositories'
import type { FamilySettings } from '@/utils/familySettings'
import {
  parseKinshipTerms,
  type KinshipTermMap
} from '@/utils/kinshipCustomTerms'

/** Never throws: pages stay usable with the defaults when this fails. */
export async function loadFamilySettings(
  gateway: Gateway
): Promise<FamilySettings> {
  const defaults = { introduction: '', kinshipTerms: {} }
  try {
    const row = await familySettingsRepository(gateway).get()
    if (!row) return { ...defaults, status: 'error' }
    return {
      introduction: row.introduction ?? '',
      kinshipTerms: parseKinshipTerms(row.kinship_terms),
      status: 'ok'
    }
  } catch (error) {
    if (error instanceof ConnectorError && error.code === 'missing_table')
      return { ...defaults, status: 'missing' }
    console.error('Failed to load family settings:', error)
    return { ...defaults, status: 'error' }
  }
}

/**
 * Saves the introduction or the family's kinship terms. `missing`: the database has no
 * settings yet (older than the app); `refused`: nothing was changed.
 */
export async function saveFamilySettings(
  gateway: Gateway,
  values: { introduction: string } | { kinship_terms: KinshipTermMap }
): Promise<'ok' | 'missing' | 'refused'> {
  try {
    const saved = await familySettingsRepository(gateway).update(values)
    return saved ? 'ok' : 'refused'
  } catch (error) {
    if (error instanceof ConnectorError && error.code === 'missing_table')
      return 'missing'
    console.error('Failed to save family settings:', error)
    return 'refused'
  }
}
