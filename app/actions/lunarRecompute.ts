'use server'

import { revalidatePath } from 'next/cache'

import { getServerTranslations } from '@/lib/i18n/server'
import {
  applyLunarRecompute as applyRecompute,
  listLunarMismatches
} from '@/services/members'
import {
  parseRecomputeIds,
  type LunarRecomputeRow
} from '@/utils/lunarRecompute'
import { getGateway } from '@/utils/supabase/gateway'
import { getIsAdmin } from '@/utils/supabase/queries'

export interface LunarRecomputeApplyResult {
  /** Rows whose lunar death date was replaced. */
  updated: number
  /** Rows left alone: deleted, already correct, or edited since the preview. */
  skipped: number
  /** Rows the database refused to update. */
  failed: number
}

/**
 * Lists the members whose saved lunar death date differs from the one
 * computed from their solar death date with the Vietnamese calendar.
 * Read-only; admins only.
 */
export async function previewLunarRecompute(): Promise<
  { rows: LunarRecomputeRow[] } | { error: string }
> {
  const [{ t }, isAdmin] = await Promise.all([
    getServerTranslations(),
    getIsAdmin()
  ])
  if (!isAdmin) return { error: t('dataAccessDenied') }

  let rows: LunarRecomputeRow[]
  try {
    rows = await listLunarMismatches(await getGateway())
  } catch (error) {
    return { error: (error as Error).message }
  }

  return {
    rows: rows.sort((a, b) => a.fullName.localeCompare(b.fullName, 'vi'))
  }
}

/**
 * Replaces the lunar death date of the given members with the recomputed one.
 *
 * The new value is computed again on the server from the current row, and
 * each update only matches while the solar and lunar dates are still the ones
 * it was computed from, so a member edited since the preview is skipped
 * instead of overwritten. Rows are updated one by one; every row update is
 * atomic and running the tool again picks up any row that failed. Admins only.
 */
export async function applyLunarRecompute(
  ids: string[]
): Promise<LunarRecomputeApplyResult | { error: string }> {
  const [{ t }, isAdmin] = await Promise.all([
    getServerTranslations(),
    getIsAdmin()
  ])
  if (!isAdmin) return { error: t('dataAccessDenied') }

  const validIds = parseRecomputeIds(ids)
  if (!validIds) return { error: t('lunarRecomputeInvalidSelection') }

  let updated: number
  let failed: number
  try {
    ;({ updated, failed } = await applyRecompute(await getGateway(), validIds))
  } catch (error) {
    return { error: (error as Error).message }
  }

  if (updated > 0) {
    revalidatePath('/dashboard')
    revalidatePath('/dashboard/members')
    revalidatePath('/dashboard/events')
  }

  return { updated, failed, skipped: validIds.length - updated - failed }
}
