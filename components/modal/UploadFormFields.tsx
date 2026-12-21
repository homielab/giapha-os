'use client'

import { useI18n } from '@/lib/i18n/useI18n'

const inputClasses =
  'bg-raised text-ink placeholder-ink-muted block w-full rounded-lg border border-line-strong  focus:border-primary focus:ring-2 focus:ring-focus focus:bg-raised text-sm px-4 py-3 transition-colors outline-none!'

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
      <div>
        <label
          htmlFor='upload-image-title'
          className='mb-1.5 block text-sm font-medium text-ink'>
          {t('imageTitle')} <span className='text-danger'>*</span>
        </label>
        <input
          id='upload-image-title'
          type='text'
          required
          value={title}
          onChange={(e) => onTitleChange(e.target.value)}
          className={inputClasses}
          placeholder={t('imageTitlePlaceholder')}
        />
      </div>

      <div>
        <label
          htmlFor='upload-image-date'
          className='mb-1.5 block text-sm font-medium text-ink'>
          {t('eventDate')}
        </label>
        <input
          id='upload-image-date'
          type='date'
          value={eventDate}
          onChange={(e) => onEventDateChange(e.target.value)}
          className={inputClasses}
        />
      </div>

      <div>
        <label
          htmlFor='upload-image-description'
          className='mb-1.5 block text-sm font-medium text-ink'>
          {t('eventDescription')}
        </label>
        <textarea
          id='upload-image-description'
          value={description}
          onChange={(e) => onDescriptionChange(e.target.value)}
          rows={3}
          className={`${inputClasses} resize-none`}
          placeholder={t('descriptionPlaceholder')}
        />
      </div>
    </div>
  )
}
