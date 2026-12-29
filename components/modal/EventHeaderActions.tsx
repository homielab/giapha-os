'use client'

import { Button } from '@homielab/vui-react/button'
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
    <Button
      variant='quiet'
      size='sm'
      icon={<XIcon className='block size-4' />}
      onClick={onClose}
      className='vui-dialog-close z-20'
      title={t('close')}
      aria-label={t('close')}
    />
  )
}
