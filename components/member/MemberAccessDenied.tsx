'use client'

import type { TranslationKey } from '@/lib/i18n/messages'
import { useI18n } from '@/lib/i18n/useI18n'

/** Shown instead of a member form to someone who may not change the family tree. */
export default function MemberAccessDenied({
  reason
}: {
  reason: TranslationKey
}) {
  const { t } = useI18n()
  return (
    <div className='flex min-h-screen items-center justify-center bg-canvas'>
      <div className='text-center'>
        <h1 className='font-display text-title font-semibold text-ink'>
          {t('accessDenied')}
        </h1>
        <p className='mt-2 text-sm text-ink-muted'>{t(reason)}</p>
      </div>
    </div>
  )
}
