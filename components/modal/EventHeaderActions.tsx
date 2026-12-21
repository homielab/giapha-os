'use client'

import { X } from 'lucide-react'

import { useI18n } from '@/lib/i18n/useI18n'

interface EventHeaderActionsProps {
  onClose: () => void
}

export default function EventHeaderActions({
  onClose
}: EventHeaderActionsProps) {
  const { t } = useI18n()
  return (
    <div className='absolute top-4 right-4 z-20 flex items-center gap-2 sm:top-5 sm:right-5'>
      <button
        type='button'
        onClick={onClose}
        className='vui-btn'
        data-variant='secondary'
        data-icon
        title={t('close')}
        aria-label={t('close')}>
        <X className='size-5' aria-hidden='true' />
      </button>
    </div>
  )
}
