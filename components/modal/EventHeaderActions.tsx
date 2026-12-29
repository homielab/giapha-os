'use client'

import { XIcon } from '@homielab/vui-react/icons'

import { useI18n } from '@/lib/i18n/useI18n'

interface EventHeaderActionsProps {
  onClose: () => void
}

export default function EventHeaderActions({
  onClose
}: EventHeaderActionsProps) {
  const { t } = useI18n()
  return (
    <button
      type='button'
      onClick={onClose}
      className='vui-btn vui-dialog-close z-20'
      data-variant='quiet'
      data-size='sm'
      data-icon
      title={t('close')}
      aria-label={t('close')}>
      <XIcon className='size-4' aria-hidden='true' />
    </button>
  )
}
