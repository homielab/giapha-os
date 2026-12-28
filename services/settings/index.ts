import { ConnectorError, type Gateway } from '@/connectors'
import {
  parseKinshipTerms,
  type KinshipTermMap
} from '@/core/kinship/kinshipCustomTerms'
import { familySettingsRepository } from '@/repositories'
import { MAX_INTRODUCTION, type FamilySettings } from '@/utils/familySettings'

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

/**
 * Saves the text about the family as typed (trimmed, one kind of line break). `too_long`:
 * over `MAX_INTRODUCTION`, nothing was written. Who may is the data source's rule
 * (administrators).
 */
export async function saveFamilyIntroduction(
  gateway: Gateway,
  introduction: string
): Promise<'ok' | 'missing' | 'refused' | 'too_long'> {
  const text = String(introduction ?? '')
    .normalize('NFC')
    .replace(/\r\n?/g, '\n')
    .trim()
  if (text.length > MAX_INTRODUCTION) return 'too_long'
  return saveFamilySettings(gateway, { introduction: text })
}

/** Saves the family's own kinship terms; what is not a valid term is left out. */
export function saveKinshipTerms(
  gateway: Gateway,
  terms: KinshipTermMap
): Promise<'ok' | 'missing' | 'refused'> {
  return saveFamilySettings(gateway, {
    kinship_terms: parseKinshipTerms(terms)
  })
}
