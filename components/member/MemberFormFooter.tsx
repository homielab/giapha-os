'use client'

import { AnimatePresence, m } from 'framer-motion'
import { useEffect, useRef } from 'react'

import { useI18n } from '@/lib/i18n/useI18n'
import { MEMBER_ERROR_ID } from '@/utils/memberForm/markInvalid'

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
  loading,
  processingAvatar,
  isEditing,
  onCancel
}: MemberFormFooterProps) {
  const { t } = useI18n()
  const barRef = useRef<HTMLDivElement>(null)

  // The bar covers the bottom of the scrolling area. Tell that area how much,
  // so a field that gets the focus (or the caret in the note) is scrolled clear
  // of the bar, whatever message the bar is showing.
  useEffect(() => {
    const bar = barRef.current
    if (!bar) return
    let scroller: HTMLElement = document.documentElement
    for (let el = bar.parentElement; el; el = el.parentElement) {
      if (/auto|scroll/.test(getComputedStyle(el).overflowY)) {
        scroller = el
        break
      }
    }
    const before = scroller.style.scrollPaddingBottom
    const observer = new ResizeObserver(() => {
      scroller.style.scrollPaddingBottom = `${bar.offsetHeight + 32}px`
    })
    observer.observe(bar)
    // Browsers apply that padding loosely when the field is already partly on
    // screen, so make sure of it. Only for the keyboard: a press focuses the
    // field before its click, and moving the page then sends the click elsewhere.
    const form = bar.closest('form')
    let byKeyboard = false
    const onKey = () => {
      byKeyboard = true
    }
    const onPointer = () => {
      byKeyboard = false
    }
    document.addEventListener('keydown', onKey, true)
    document.addEventListener('pointerdown', onPointer, true)
    const clear = (e: FocusEvent) => {
      const field = e.target as HTMLElement
      if (!byKeyboard || bar.contains(field)) return
      const over =
        field.getBoundingClientRect().bottom -
        bar.getBoundingClientRect().top +
        12
      if (over > 0) scroller.scrollBy({ top: over })
    }
    form?.addEventListener('focusin', clear)
    return () => {
      observer.disconnect()
      form?.removeEventListener('focusin', clear)
      document.removeEventListener('keydown', onKey, true)
      document.removeEventListener('pointerdown', onPointer, true)
      scroller.style.scrollPaddingBottom = before
    }
  }, [])

  // Stays at the bottom of the screen (or of the dialog's scroll area) while the
  // form scrolls behind it, so Save and any message are always in reach.
  return (
    <div
      ref={barRef}
      className='sticky bottom-[calc(var(--bottom-bar,0px)+max(0.75rem,env(safe-area-inset-bottom)))] z-10 flex flex-col gap-3'>
      <AnimatePresence>
        {error && (
          <m.div
            key='error'
            role='alert'
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className='vui-alert shadow-md'
            data-tone='danger'>
            <p id={MEMBER_ERROR_ID} className='vui-alert-text'>
              {error}
            </p>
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
            role='alert'
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className='vui-alert shadow-md'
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
            role='alert'
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className='vui-alert shadow-md'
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

      <div className='vui-card flex justify-end gap-3 p-3 shadow-md sm:gap-4'>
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
            <span className='vui-spinner' data-size='sm' aria-hidden='true' />
          )}
          {loading
            ? t('saving')
            : isEditing
              ? t('saveChanges')
              : t('addMember')}
        </button>
      </div>
    </div>
  )
}
