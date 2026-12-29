'use client'

import { Button } from '@homielab/vui-react/button'
import {
  AlertDialog,
  AlertDialogActions,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle
} from '@homielab/vui-react/dialog'
import { TriangleAlertIcon } from '@homielab/vui-react/icons'
import { useRef } from 'react'

import { useDialogClose } from '@/hooks/useDialogClose'
import { useI18n } from '@/lib/i18n/useI18n'

interface DiscardChangesDialogProps {
  onKeepEditing: () => void
  onDiscard: () => void
}

/** Asks before the changes of a form are thrown away. Mount it to ask. */
export default function DiscardChangesDialog({
  onKeepEditing,
  onDiscard
}: DiscardChangesDialogProps) {
  const { t } = useI18n()
  const keepRef = useRef<HTMLButtonElement>(null)
  const onOpenChange = useDialogClose(true, onKeepEditing)
  return (
    <AlertDialog open onOpenChange={onOpenChange}>
      <AlertDialogContent initialFocus={keepRef} className='max-w-md'>
        <div className='flex items-start gap-4'>
          <div className='mt-1 shrink-0 rounded-full bg-accent-soft p-3 text-accent'>
            <TriangleAlertIcon className='block size-6' aria-hidden='true' />
          </div>
          <div>
            <AlertDialogTitle>{t('discardChangesTitle')}</AlertDialogTitle>
            <AlertDialogDescription className='mt-2 text-sm'>
              {t('discardChangesBody')}
            </AlertDialogDescription>
          </div>
        </div>
        <AlertDialogActions>
          <Button variant='danger' onClick={onDiscard}>
            {t('discardChanges')}
          </Button>
          <Button ref={keepRef} onClick={onKeepEditing}>
            {t('keepEditing')}
          </Button>
        </AlertDialogActions>
      </AlertDialogContent>
    </AlertDialog>
  )
}
