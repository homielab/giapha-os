'use client'

import { X } from 'lucide-react'
import { isRedirectError } from 'next/dist/client/components/redirect-error'
import { useState } from 'react'

import { deleteMemberProfile } from '@/app/actions/member'
import { useInvalidate } from '@/lib/data/ConnectorProvider'
import { useI18n } from '@/lib/i18n/useI18n'
import { noticeAria } from '@/utils/a11y'
import { memberSearchCache } from '@/utils/memberSearchCache'

interface DeleteMemberButtonProps {
  memberId: string
  className?: string
}

export default function DeleteMemberButton({
  memberId,
  className = ''
}: DeleteMemberButtonProps) {
  const { t } = useI18n()
  const invalidate = useInvalidate()
  const [isDeleting, setIsDeleting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleDelete = async () => {
    if (!window.confirm(t('deleteProfileConfirm'))) {
      return
    }

    setIsDeleting(true)
    setError(null)
    try {
      const result = await deleteMemberProfile(memberId)
      if (result?.error) {
        setError(result.error)
        return
      }
      // Note: the server action will redirect on success
    } catch (err) {
      if (isRedirectError(err)) {
        memberSearchCache.clear()
        // Deleted by a server action: the member, their relationships and private details.
        invalidate()
        throw err
      }
      console.error('Delete failed:', err)
      setError(err instanceof Error ? err.message : t('deleteProfileError'))
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <div className={`relative ${className}`}>
      <button
        onClick={handleDelete}
        disabled={isDeleting}
        type='button'
        className='vui-btn w-full'
        data-variant='danger'>
        {isDeleting ? t('deletingProfile') : t('deleteProfile')}
      </button>

      {error && (
        <div
          {...noticeAria('error')}
          className='vui-alert animate-in fade-in slide-in-from-top-2 absolute top-full right-0 z-50 mt-2 w-72 duration-200'
          data-tone='danger'>
          <div className='flex items-start justify-between gap-2'>
            <p className='vui-alert-text'>{error}</p>
            <button
              type='button'
              onClick={() => setError(null)}
              aria-label={t('clearError')}
              title={t('clearError')}
              className='vui-btn shrink-0'
              data-variant='quiet'
              data-size='sm'
              data-icon>
              <X className='size-4' aria-hidden='true' />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
