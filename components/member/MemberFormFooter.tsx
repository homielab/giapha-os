'use client'

import { AnimatePresence, m } from 'framer-motion'
import { Loader2 } from 'lucide-react'
import { RefObject } from 'react'

import { formSectionVariants } from '@/components/member/memberFormStyles'
import { useI18n } from '@/lib/i18n/useI18n'

interface MemberFormFooterProps {
  error: string | null
  /** Set when someone else changed the person: shows a reload button. */
  onReload?: () => void
  /** "Saved, but…" message; the user continues with onContinue. */
  warning: string | null
  onContinue: () => void
  /** "Save anyway?" question; the user answers with onConfirm. */
  confirmation: string | null
  onConfirm: () => void
  errorRef: RefObject<HTMLDivElement | null>
  loading: boolean
  processingAvatar: boolean
  isEditing: boolean
  onCancel: () => void
}

export default function MemberFormFooter({
  error,
  onReload,
  warning,
  onContinue,
  confirmation,
  onConfirm,
  errorRef,
  loading,
  processingAvatar,
  isEditing,
  onCancel
}: MemberFormFooterProps) {
  const { t } = useI18n()
  return (
    <>
      <AnimatePresence>
        {error && (
          <m.div
            key='error'
            ref={errorRef}
            role='alert'
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className='vui-alert'
            data-tone='danger'>
            <p className='vui-alert-text'>{error}</p>
            {onReload && (
              <div className='vui-alert-actions'>
                <button
                  type='button'
                  onClick={onReload}
                  className='vui-btn'
                  data-variant='secondary'
                  data-size='sm'>
                  {t('reloadPage')}
                </button>
              </div>
            )}
          </m.div>
        )}
        {confirmation && (
          <m.div
            key='confirmation'
            ref={error ? undefined : errorRef}
            role='alert'
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className='vui-alert'
            data-tone='accent'>
            <p className='vui-alert-text whitespace-pre-line'>{confirmation}</p>
            <div className='vui-alert-actions'>
              <button
                type='button'
                onClick={onConfirm}
                className='vui-btn'
                data-variant='secondary'
                data-size='sm'>
                {t('continueAction')}
              </button>
            </div>
          </m.div>
        )}
        {warning && (
          <m.div
            key='warning'
            ref={error || confirmation ? undefined : errorRef}
            role='alert'
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className='vui-alert'
            data-tone='accent'>
            <p className='vui-alert-text'>{warning}</p>
            <div className='vui-alert-actions'>
              <button
                type='button'
                onClick={onContinue}
                className='vui-btn'
                data-variant='secondary'
                data-size='sm'>
                {t('continueAction')}
              </button>
            </div>
          </m.div>
        )}
      </AnimatePresence>

      <m.div
        variants={formSectionVariants}
        initial='hidden'
        animate='show'
        transition={{ delay: 0.2 }}
        className='flex justify-end gap-3 pt-6 sm:gap-4'>
        <button
          type='button'
          onClick={onCancel}
          className='vui-btn'
          data-variant='secondary'>
          {t('cancel')}
        </button>
        <button
          type='submit'
          disabled={loading || processingAvatar}
          className='vui-btn'
          data-variant='primary'>
          {loading && (
            <Loader2 className='size-4 animate-spin' aria-hidden='true' />
          )}
          {loading
            ? t('saving')
            : isEditing
              ? t('saveChanges')
              : t('addMember')}
        </button>
      </m.div>
    </>
  )
}
