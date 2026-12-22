'use server'

import { revalidatePath } from 'next/cache'

import { getServerTranslations } from '@/lib/i18n/server'
import { isMissingTable, MAX_INTRODUCTION } from '@/utils/familySettings'
import {
  parseKinshipTerms,
  type KinshipTermMap
} from '@/utils/kinshipCustomTerms'
import { getIsAdmin, getSupabase } from '@/utils/supabase/queries'

type SaveResult = { error?: string }

async function saveSettings(
  values: { introduction: string } | { kinship_terms: KinshipTermMap }
): Promise<SaveResult> {
  const [{ t }, isAdmin] = await Promise.all([
    getServerTranslations(),
    getIsAdmin()
  ])
  if (!isAdmin) return { error: t('dataAccessDenied') }

  const supabase = await getSupabase()
  const { data, error } = await supabase
    .from('family_settings')
    .update(values)
    .eq('id', 1)
    .select('id')
  if (isMissingTable(error)) return { error: t('familySettingsUpgrade') }
  // Row-level security refuses an update by changing no row.
  if (error || !data?.length) {
    if (error) console.error('Failed to save family settings:', error.message)
    return { error: t('familySettingsSaveFailed') }
  }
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
