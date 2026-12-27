'use server'

import { revalidatePath } from 'next/cache'

import { ConnectorError, type MergeSummary } from '@/connectors'
import { getConnector, getGateway } from '@/connectors/cloud/serverConnector'
import { getIsAdmin } from '@/connectors/cloud/serverSession'
import { getServerTranslations } from '@/lib/i18n/server'
import {
  loadMergePreview as loadPreview,
  mergeMembers
} from '@/services/members'
import { mergeIdsProblem, type MergePreview } from '@/utils/mergePersons'

export type { MergeSummary }

type MergeResult = { summary: MergeSummary } | { error: string }

const messageOf = (error: unknown) =>
  error instanceof Error ? error.message : String(error)

/**
 * Everything the preview shows, fetched read-only for two members. Admins
 * only, like the duplicate scan itself.
 */
export async function loadMergePreview(
  keepId: string,
  dropId: string
): Promise<MergePreview | { error: string }> {
  const [{ t }, isAdmin] = await Promise.all([
    getServerTranslations(),
    getIsAdmin()
  ])
  if (!isAdmin) return { error: t('dataAccessDenied') }
  const problem = mergeIdsProblem(keepId, dropId)
  if (problem === 'same') return { error: t('mergeSameMember') }
  if (problem === 'invalid') return { error: t('mergeInvalidMember') }

  try {
    const preview = await loadPreview(await getGateway(), keepId, dropId)
    return preview ?? { error: t('mergeMemberMissing') }
  } catch (error: unknown) {
    return { error: messageOf(error) }
  }
}

/**
 * Merges the dropped member into the kept one in one database transaction.
 * There is no undo; the UI asks for a backup and a typed confirmation first.
 */
export async function mergePersons(
  keepId: string,
  dropId: string
): Promise<MergeResult> {
  const [{ t }, isAdmin] = await Promise.all([
    getServerTranslations(),
    getIsAdmin()
  ])
  if (!isAdmin) return { error: t('dataAccessDenied') }
  if (!keepId || !dropId || keepId === dropId)
    return { error: t('mergeSameMember') }

  let summary: MergeSummary
  try {
    summary = await mergeMembers(await getConnector(), keepId, dropId)
  } catch (error: unknown) {
    if (error instanceof ConnectorError && error.code === 'missing_procedure')
      return { error: t('mergeUpgradeDatabase') }
    return { error: t('mergeFailed', { error: messageOf(error) }) }
  }

  revalidatePath('/dashboard')
  revalidatePath('/dashboard/members')
  revalidatePath('/dashboard/data')

  return { summary }
}
