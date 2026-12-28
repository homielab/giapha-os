import { useRouter } from 'next/navigation'
import { useState } from 'react'

import { useConnector } from '@/lib/data/ConnectorProvider'
import { useI18n } from '@/lib/i18n/useI18n'
import { removeMember } from '@/services/members'
import { memberSearchCache } from '@/utils/memberSearchCache'

/**
 * Deletes a member after a confirmation, then opens the list. `onDeleted` runs
 * once the member is gone, before the list opens; `error` says why a delete was
 * refused.
 */
export function useDeleteMember(memberId: string, onDeleted?: () => void) {
  const { t } = useI18n()
  const router = useRouter()
  const connector = useConnector()
  const [isDeleting, setIsDeleting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const deleteMember = async () => {
    if (!window.confirm(t('deleteProfileConfirm'))) return

    setIsDeleting(true)
    setError(null)
    try {
      const outcome = await removeMember(connector, memberId)
      if (outcome !== 'deleted') {
        setError(
          t(
            outcome === 'has_relationships'
              ? 'memberHasRelationships'
              : 'memberDeleteAccessDenied'
          )
        )
        return
      }
      memberSearchCache.clear()
      onDeleted?.()
      router.push('/dashboard/members')
    } catch (err) {
      console.error('Delete failed:', err)
      setError(t('memberDeleteError'))
    } finally {
      setIsDeleting(false)
    }
  }

  return { deleteMember, isDeleting, error, clearError: () => setError(null) }
}
