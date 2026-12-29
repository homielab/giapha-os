'use client'

import { Alert } from '@homielab/vui-react/alert'
import { Button } from '@homielab/vui-react/button'
import { Spinner } from '@homielab/vui-react/spinner'
import { useLayoutEffect, useRef } from 'react'

import { useI18n } from '@/lib/i18n/useI18n'

export type PartLoadState = 'loading' | 'failed' | 'failedAgain'

interface PartLoadingDialogProps {
  /** The name of what is loading, for screen readers. */
  label: string
  state: PartLoadState
  onRetry: () => void
  onClose: () => void
}

/**
 * Stands in for a dialog or menu while its code is fetched, and says so when that
 * fails. It is the browser's own `<dialog>`, because the `Dialog` of vui-react is part
 * of the code being fetched. The browser moves the focus in, keeps it there, and gives
 * it back on `close()`.
 */
export default function PartLoadingDialog({
  label,
  state,
  onRetry,
  onClose
}: PartLoadingDialogProps) {
  const { t } = useI18n()
  const ref = useRef<HTMLDialogElement>(null)

  // Layout effect: the focus is back on the opener before the real dialog mounts and
  // remembers where to return it.
  useLayoutEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])

  return (
    <dialog
      ref={ref}
      aria-label={label}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
      className='m-auto w-[calc(100%-2rem)] max-w-sm rounded-lg border border-line bg-raised text-ink shadow-md backdrop:bg-black/50'>
      <div className='flex flex-col items-center gap-4 p-6'>
        {state === 'loading' ? (
          <p className='flex items-center gap-3 text-sm'>
            <Spinner aria-hidden='true' />
            <span role='status'>{t('loadingMember')}</span>
          </p>
        ) : (
          <Alert tone='danger' live className='w-full'>
            {t(state === 'failed' ? 'partLoadFailed' : 'partLoadFailedAgain')}
          </Alert>
        )}
        <div className='flex flex-wrap justify-center gap-2'>
          <Button variant='secondary' onClick={onClose}>
            {t('close')}
          </Button>
          {state === 'failed' && (
            <Button onClick={onRetry}>{t('tryAgain')}</Button>
          )}
          {state === 'failedAgain' && (
            <Button onClick={() => window.location.reload()}>
              {t('reloadPage')}
            </Button>
          )}
        </div>
      </div>
    </dialog>
  )
}
