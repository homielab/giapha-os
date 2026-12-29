'use client'

import { Alert } from '@homielab/vui-react/alert'
import { Button } from '@homielab/vui-react/button'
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
    <Alert
      role='alert'
      tone={TONES[tone]}
      className='animate-in fade-in slide-in-from-top-2 mt-4 items-center'>
      <div className='flex items-center justify-between gap-2'>
        <p>{error}</p>
        <Button
          variant='quiet'
          size='sm'
          icon={<XIcon className='block size-4' />}
          onClick={onDismiss}
          aria-label={t('clearError')}
          title={t('clearError')}
          className='shrink-0'
        />
      </div>
    </Alert>
  )
}
