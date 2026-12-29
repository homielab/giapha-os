'use client'

import { Alert } from '@homielab/vui-react/alert'
import { AnimatePresence, m } from 'framer-motion'

interface EventErrorBannerProps {
  error: string | null
}

export default function EventErrorBanner({ error }: EventErrorBannerProps) {
  return (
    <AnimatePresence>
      {error && (
        <m.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className='mb-6'>
          <Alert tone='danger' live>
            {error}
          </Alert>
        </m.div>
      )}
    </AnimatePresence>
  )
}
