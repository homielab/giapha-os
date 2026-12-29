'use client'

import { UnplugIcon } from '@homielab/vui-react/icons'
import { useId, useState } from 'react'

import { useModalA11y } from '@/hooks/useModalA11y'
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
  const titleId = useId()
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const close = () => {
    if (!busy) onClose()
  }
  const dialogRef = useModalA11y(close)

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
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      className='items-center justify-center p-4 outline-none open:flex'>
      <div
        className='absolute inset-0 cursor-pointer bg-scrim/60'
        onClick={close}
      />
      <div className='vui-dialog relative z-10 w-full max-w-md'>
        <h2 id={titleId} className='vui-dialog-title break-words'>
          {t('sourceForgetTitle', { name: source.name })}
        </h2>
        <p className='mt-2 text-sm leading-relaxed text-ink-muted'>
          {t('sourceForgetText')}
        </p>
        <p className='mt-2 text-sm break-all text-ink-muted'>{source.site}</p>
        {failed && (
          <p className='vui-alert mt-3' data-tone='danger' role='alert'>
            {t('sourceForgetFailed')}
          </p>
        )}
        <div className='vui-dialog-actions'>
          <button
            type='button'
            onClick={close}
            disabled={busy}
            data-autofocus
            className='vui-btn'
            data-variant='quiet'>
            {t('cancel')}
          </button>
          <button
            type='button'
            onClick={forget}
            disabled={busy}
            className='vui-btn'
            data-variant='danger'>
            <UnplugIcon className='size-4' aria-hidden='true' />
            {busy ? t('processing') : t('sourceForgetConfirm')}
          </button>
        </div>
      </div>
    </dialog>
  )
}
