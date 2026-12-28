'use client'

import { AnimatePresence, m } from 'framer-motion'
import type { ReactNode } from 'react'

import { noticeAria } from '@/utils/a11y'

interface ImportStatus {
  type: 'success' | 'error'
  message: string | undefined
}

export default function ImportStatusMessage({
  status,
  action
}: {
  status: ImportStatus | null
  /** A follow-up button shown after the message. */
  action?: ReactNode
}) {
  return (
    <AnimatePresence>
      {status && (
        <m.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          {...noticeAria(status.type)}
          className='vui-alert'
          data-tone={status.type === 'success' ? 'success' : 'danger'}>
          <p className='vui-alert-text text-sm whitespace-pre-line'>
            {status.message}
          </p>
          {action ? <div className='vui-alert-actions'>{action}</div> : null}
        </m.div>
      )}
    </AnimatePresence>
  )
}
