import type { Person } from '@/core/types'

/**
 * The member a save is compared with: the one the form was opened with (or the one it
 * created), carrying the `updated_at` of the form's own last write so that saving again
 * is not taken as a conflict.
 *
 * `opened` must stay what the form first received. The page behind the form is rendered
 * again after each write; were the form to follow it, saving again after a step failed
 * would find nothing changed and skip that step: the descendants' generations not
 * shifted, a replaced photo left in storage.
 */
export function saveBaseline(
  opened: Person | undefined,
  created: Person | null,
  savedUpdatedAt: string | null
): Person | undefined {
  if (created) return created
  return opened && savedUpdatedAt
    ? { ...opened, updated_at: savedUpdatedAt }
    : opened
}
