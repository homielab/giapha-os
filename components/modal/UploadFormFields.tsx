'use client'

import { Input } from '@homielab/vui-react/input'
import { Textarea } from '@homielab/vui-react/textarea'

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
      <Input
        id='upload-image-title'
        label={t('imageTitle')}
        type='text'
        required
        value={title}
        onChange={(e) => onTitleChange(e.target.value)}
        placeholder={t('imageTitlePlaceholder')}
      />
      <Input
        id='upload-image-date'
        label={t('eventDate')}
        type='date'
        value={eventDate}
        onChange={(e) => onEventDateChange(e.target.value)}
      />
      <Textarea
        id='upload-image-description'
        label={t('eventDescription')}
        value={description}
        onChange={(e) => onDescriptionChange(e.target.value)}
        rows={3}
        className='resize-none py-2'
        placeholder={t('descriptionPlaceholder')}
      />
    </div>
  )
}
