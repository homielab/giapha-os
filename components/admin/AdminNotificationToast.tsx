'use client'

import { AnimatePresence, m } from 'framer-motion'

import { noticeAria } from '@/utils/a11y'

export interface AdminNotification {
  message: string
  type: 'success' | 'error' | 'info'
}

interface AdminNotificationToastProps {
  notification: AdminNotification | null
}

export default function AdminNotificationToast({
  notification
}: AdminNotificationToastProps) {
  return (
    <AnimatePresence>
      {notification && (
        <m.div
          initial={{ opacity: 0, y: -20, x: '-50%' }}
          animate={{ opacity: 1, y: 0, x: '-50%' }}
          exit={{ opacity: 0, y: -20, x: '-50%' }}
          {...noticeAria(notification.type)}
          className='vui-toast fixed top-1/2 left-1/2 z-100 max-w-[90vw] min-w-[320px]'
          data-tone={
            notification.type === 'error' ? 'danger' : notification.type
          }>
          <p className='vui-toast-title text-sm'>{notification.message}</p>
        </m.div>
      )}
    </AnimatePresence>
  )
}
