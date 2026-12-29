'use client'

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
          <button
            type='button'
            onClick={onDiscard}
            className='vui-btn'
            data-variant='danger'>
            {t('discardChanges')}
          </button>
          <button
            type='button'
            onClick={onKeepEditing}
            className='vui-btn'
            data-variant='primary'
            data-autofocus>
            {t('keepEditing')}
          </button>
        </div>
      </div>
    </dialog>
  )
}
