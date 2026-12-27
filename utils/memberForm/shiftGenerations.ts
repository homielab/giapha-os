import type { ShiftGenerationsResult } from '@/services/members'

import type { MemberFormSubmitContext } from './types'

/** What the form says when the descendants' generations were not moved; nothing when they were. */
export function shiftGenerationsError(
  result: ShiftGenerationsResult,
  t: MemberFormSubmitContext['t']
): string | undefined {
  switch (result.status) {
    case 'ok':
      return undefined
    case 'invalid_person':
      return t('invalidProfile')
    case 'invalid_delta':
      return t('invalidGenerationDelta')
    case 'relationships_unread':
      return t('relationshipsFetchError')
    case 'generations_unread':
      return t('generationsFetchError')
    case 'failed':
      return result.legacy
        ? `${t('descendantGenerationUpdateError')} ${t('generationUpgradeDatabase')}`
        : t('generationTransactionError', { error: result.error })
  }
}
