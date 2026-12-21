'use client'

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
          role='alert'
          className='vui-alert mb-6'
          data-tone='danger'>
          <p className='vui-alert-text'>{error}</p>
        </m.div>
      )}
    </AnimatePresence>
  )
}
