'use client'

import { XIcon } from '@homielab/vui-react/icons'

import { useI18n } from '@/lib/i18n/useI18n'

const TONES = {
  error: 'danger',
  warning: 'accent'
} as const

export default function RelationshipErrorBanner({
  error,
  onDismiss,
  tone = 'error'
}: {
  error: string
  onDismiss: () => void
  tone?: keyof typeof TONES
}) {
  const { t } = useI18n()
  return (
    <div
      role='alert'
      className='vui-alert animate-in fade-in slide-in-from-top-2 mt-4 items-center'
      data-tone={TONES[tone]}>
      <div className='flex items-center justify-between gap-2'>
        <p className='vui-alert-text'>{error}</p>
        <button
          type='button'
          onClick={onDismiss}
          aria-label={t('clearError')}
          title={t('clearError')}
          className='vui-btn shrink-0'
          data-variant='quiet'
          data-size='sm'
          data-icon>
          <XIcon className='size-4' aria-hidden='true' />
        </button>
      </div>
    </div>
  )
}
