'use client'

import { Alert } from '@homielab/vui-react/alert'
import { Button } from '@homielab/vui-react/button'
import {
  AlertDialog,
  AlertDialogActions,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle
} from '@homielab/vui-react/dialog'
import { UnplugIcon } from '@homielab/vui-react/icons'
import { useRef, useState } from 'react'

import { useDialogClose } from '@/hooks/useDialogClose'
import { forgetCloud } from '@/lib/app/cloudSource'
import type { CloudSource } from '@/lib/app/cloudSources'
import { useI18n } from '@/lib/i18n/useI18n'

/**
 * Asks before the app signs out of a family's site and forgets it. Nothing on the
 * family's server changes.
 */
export default function ForgetSourceDialog({
  source,
  onClose,
  onForgotten
}: {
  source: CloudSource
  onClose: () => void
  onForgotten: () => void
}) {
  const { t } = useI18n()
  const cancelRef = useRef<HTMLButtonElement>(null)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const close = () => {
    if (!busy) onClose()
  }
  const onOpenChange = useDialogClose(true, close)

  const forget = async () => {
    setBusy(true)
    setFailed(false)
    try {
      await forgetCloud(source)
      onForgotten()
    } catch (error) {
      console.error('Forgetting a family site failed:', error)
      setFailed(true)
      setBusy(false)
    }
  }

  return (
    <AlertDialog open onOpenChange={onOpenChange}>
      <AlertDialogContent initialFocus={cancelRef} className='max-w-md'>
        <AlertDialogTitle className='break-words'>
          {t('sourceForgetTitle', { name: source.name })}
        </AlertDialogTitle>
        <AlertDialogDescription className='mt-2 text-sm leading-relaxed'>
          {t('sourceForgetText')}
        </AlertDialogDescription>
        <p className='mt-2 text-sm break-all text-ink-muted'>{source.site}</p>
        {failed && (
          <Alert tone='danger' live className='mt-3'>
            {t('sourceForgetFailed')}
          </Alert>
        )}
        <AlertDialogActions>
          <Button
            ref={cancelRef}
            variant='quiet'
            onClick={close}
            disabled={busy}>
            {t('cancel')}
          </Button>
          <Button
            variant='danger'
            icon={<UnplugIcon className='block size-4' />}
            onClick={forget}
            loading={busy}>
            {busy ? t('processing') : t('sourceForgetConfirm')}
          </Button>
        </AlertDialogActions>
      </AlertDialogContent>
    </AlertDialog>
  )
}
