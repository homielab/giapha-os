'use client'

import { Button } from '@homielab/vui-react/button'
import { m } from 'framer-motion'

import { useI18n } from '@/lib/i18n/useI18n'

interface EventModalFooterProps {
  isEdit: boolean
  loading: boolean
  onDelete: () => void
  onClose: () => void
}

export default function EventModalFooter({
  isEdit,
  loading,
  onDelete,
  onClose
}: EventModalFooterProps) {
  const { t } = useI18n()
  return (
    <m.div
      variants={{}}
      initial='hidden'
      animate='show'
      transition={{ delay: 0.1 }}
      className='flex flex-col-reverse items-stretch justify-between gap-4 pt-4 sm:flex-row sm:items-center sm:pt-6'>
      {isEdit ? (
        <Button
          variant='danger'
          onClick={onDelete}
          disabled={loading}
          className='w-full sm:w-auto'>
          {t('deleteEvent')}
        </Button>
      ) : (
        <div className='hidden sm:block' /> /* Empty div to push right buttons to end on desktop */
      )}

      <div className='flex w-full flex-col gap-3 sm:w-auto sm:flex-row'>
        <Button
          variant='secondary'
          onClick={onClose}
          disabled={loading}
          className='w-full sm:w-auto'>
          {t('restoreCancel')}
        </Button>
        <Button type='submit' loading={loading} className='w-full sm:w-auto'>
          {loading ? t('savingEvent') : t('saveEvent')}
        </Button>
      </div>
    </m.div>
  )
}
