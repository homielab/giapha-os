'use client'

import { Alert } from '@homielab/vui-react/alert'
import { AnimatePresence, m } from 'framer-motion'
import type { ReactNode } from 'react'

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
          exit={{ opacity: 0, y: -10 }}>
          <Alert
            tone={status.type === 'success' ? 'success' : 'danger'}
            live
            actions={action}
            className='text-sm whitespace-pre-line'>
            {status.message}
          </Alert>
        </m.div>
      )}
    </AnimatePresence>
  )
}
