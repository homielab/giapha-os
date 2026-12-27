'use server'

import { revalidatePath } from 'next/cache'

import { getGateway } from '@/connectors/cloud/serverConnector'
import { getIsAdmin } from '@/connectors/cloud/serverSession'
import { getServerTranslations } from '@/lib/i18n/server'
import { saveFamilySettings } from '@/services/settings'
import { MAX_INTRODUCTION } from '@/utils/familySettings'
import {
  parseKinshipTerms,
  type KinshipTermMap
} from '@/utils/kinshipCustomTerms'

type SaveResult = { error?: string }

async function saveSettings(
  values: { introduction: string } | { kinship_terms: KinshipTermMap }
): Promise<SaveResult> {
  const [{ t }, isAdmin] = await Promise.all([
    getServerTranslations(),
    getIsAdmin()
  ])
  if (!isAdmin) return { error: t('dataAccessDenied') }

  const saved = await saveFamilySettings(await getGateway(), values)
  if (saved === 'missing') return { error: t('familySettingsUpgrade') }
  // Nothing was changed: the user may not, or the write failed.
  if (saved !== 'ok') return { error: t('familySettingsSaveFailed') }
  return {}
}

/** Saves the text about the family. Admins only. */
export async function saveFamilyIntroduction(
  introduction: string
): Promise<SaveResult> {
  const text = String(introduction ?? '')
    .normalize('NFC')
    .replace(/\r\n?/g, '\n')
    .trim()
  if (text.length > MAX_INTRODUCTION) {
    const { t } = await getServerTranslations()
    return { error: t('familyIntroTooLong', { max: MAX_INTRODUCTION }) }
  }
  const result = await saveSettings({ introduction: text })
  if (!result.error) {
    revalidatePath('/dashboard/family')
    revalidatePath('/dashboard/lineage/book')
  }
  return result
}

/** Saves the family's own kinship terms. Admins only. */
export async function saveKinshipTerms(
  terms: KinshipTermMap
): Promise<SaveResult> {
  const result = await saveSettings({ kinship_terms: parseKinshipTerms(terms) })
  if (!result.error) revalidatePath('/dashboard/kinship')
  return result
}
