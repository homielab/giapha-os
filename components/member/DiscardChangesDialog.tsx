'use client'

import { Button } from '@homielab/vui-react/button'
import { TriangleAlertIcon } from '@homielab/vui-react/icons'
import { useId } from 'react'

import { useModalA11y } from '@/hooks/useModalA11y'
import { useI18n } from '@/lib/i18n/useI18n'

interface DiscardChangesDialogProps {
  onKeepEditing: () => void
  onDiscard: () => void
}

export default function DiscardChangesDialog({
  onKeepEditing,
  onDiscard
}: DiscardChangesDialogProps) {
  const { t } = useI18n()
  const titleId = useId()
  const bodyId = useId()
  const dialogRef = useModalA11y(onKeepEditing)
  return (
    <dialog
      ref={dialogRef}
      role='alertdialog'
      aria-labelledby={titleId}
      aria-describedby={bodyId}
      className='items-center justify-center p-4 outline-none open:flex'>
      <div
        className='absolute inset-0 cursor-pointer bg-scrim/60'
        onClick={onKeepEditing}
      />
      <div className='vui-dialog z-10 w-full max-w-md'>
        <div className='flex items-start gap-4'>
          <div className='mt-1 shrink-0 rounded-full bg-accent-soft p-3 text-accent'>
            <TriangleAlertIcon className='block size-6' aria-hidden='true' />
          </div>
          <div>
            <h3 id={titleId} className='vui-dialog-title'>
              {t('discardChangesTitle')}
            </h3>
            <p id={bodyId} className='mt-2 text-sm text-ink-muted'>
              {t('discardChangesBody')}
            </p>
          </div>
        </div>
        <div className='vui-dialog-actions'>
          <Button variant='danger' onClick={onDiscard}>
            {t('discardChanges')}
          </Button>
          <Button onClick={onKeepEditing} data-autofocus>
            {t('keepEditing')}
          </Button>
        </div>
      </div>
    </dialog>
  )
}
