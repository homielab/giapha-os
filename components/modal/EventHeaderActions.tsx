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
        className='flex size-10 items-center justify-center rounded-full border border-line bg-sunken/80 text-ink-muted transition-colors hover:bg-line hover:text-ink'
        aria-label={t('close')}>
        <X className='size-5' />
      </button>
    </div>
  )
}
