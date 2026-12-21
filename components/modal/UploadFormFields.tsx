'use client'

import { useI18n } from '@/lib/i18n/useI18n'

interface UploadFormFieldsProps {
  title: string
  eventDate: string
  description: string
  onTitleChange: (value: string) => void
  onEventDateChange: (value: string) => void
  onDescriptionChange: (value: string) => void
}

export default function UploadFormFields({
  title,
  eventDate,
  description,
  onTitleChange,
  onEventDateChange,
  onDescriptionChange
}: UploadFormFieldsProps) {
  const { t } = useI18n()
  return (
    <div className='space-y-4'>
      <div className='vui-field'>
        <label htmlFor='upload-image-title' className='vui-label'>
          {t('imageTitle')} <span className='vui-required'>*</span>
        </label>
        <input
          id='upload-image-title'
          type='text'
          required
          value={title}
          onChange={(e) => onTitleChange(e.target.value)}
          className='vui-input w-full'
          placeholder={t('imageTitlePlaceholder')}
        />
      </div>

      <div className='vui-field'>
        <label htmlFor='upload-image-date' className='vui-label'>
          {t('eventDate')}
        </label>
        <input
          id='upload-image-date'
          type='date'
          value={eventDate}
          onChange={(e) => onEventDateChange(e.target.value)}
          className='vui-input w-full'
        />
      </div>

      <div className='vui-field'>
        <label htmlFor='upload-image-description' className='vui-label'>
          {t('eventDescription')}
        </label>
        <textarea
          id='upload-image-description'
          value={description}
          onChange={(e) => onDescriptionChange(e.target.value)}
          rows={3}
          className='vui-input w-full resize-none py-2'
          placeholder={t('descriptionPlaceholder')}
        />
      </div>
    </div>
  )
}
