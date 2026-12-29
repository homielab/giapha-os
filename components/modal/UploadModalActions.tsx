'use client'

import { Button } from '@homielab/vui-react/button'

import { useI18n } from '@/lib/i18n/useI18n'

interface UploadModalActionsProps {
  isUploading: boolean
  canSubmit: boolean
  isEdit: boolean
  onClose: () => void
}

export default function UploadModalActions({
  isUploading,
  canSubmit,
  isEdit,
  onClose
}: UploadModalActionsProps) {
  const { t } = useI18n()
  return (
    <div className='flex justify-end gap-3 border-t border-line pt-4'>
      <Button variant='secondary' onClick={onClose} disabled={isUploading}>
        {t('restoreCancel')}
      </Button>
      <Button
        type='submit'
        form='upload-form'
        loading={isUploading}
        disabled={!canSubmit}>
        {isUploading
          ? t('savingEvent')
          : isEdit
            ? t('saveChanges')
            : t('saveImage')}
      </Button>
    </div>
  )
}
