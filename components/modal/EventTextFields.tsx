'use client'

import { AlignLeftIcon, MapPinIcon } from '@homielab/vui-react/icons'
import { Input } from '@homielab/vui-react/input'
import { Textarea } from '@homielab/vui-react/textarea'

import { MAX_NOTE } from '@/core/members/limits'
import { useI18n } from '@/lib/i18n/useI18n'

interface EventTextFieldsProps {
  location: string
  content: string
  onLocationChange: (value: string) => void
  onContentChange: (value: string) => void
}

export default function EventTextFields({
  location,
  content,
  onLocationChange,
  onContentChange
}: EventTextFieldsProps) {
  const { t } = useI18n()
  return (
    <>
      <div className='grid grid-cols-1 gap-y-1'>
        <MapPinIcon
          className='pointer-events-none z-10 col-start-1 row-start-2 ml-3 size-4 self-center text-ink-muted'
          aria-hidden='true'
        />
        <Input
          id='custom-event-location'
          label={t('location')}
          type='text'
          className='row-start-2 pl-9'
          fieldClassName='contents *:col-start-1'
          placeholder={t('locationPlaceholder')}
          maxLength={MAX_NOTE}
          value={location}
          onChange={(e) => onLocationChange(e.target.value)}
        />
      </div>

      <div className='grid grid-cols-1 gap-y-1'>
        <AlignLeftIcon
          className='pointer-events-none z-10 col-start-1 row-start-2 mt-3 ml-3 size-4 self-start text-ink-muted'
          aria-hidden='true'
        />
        <Textarea
          id='custom-event-details'
          label={t('details')}
          rows={3}
          className='custom-scrollbar row-start-2 resize-none py-2 pl-9'
          fieldClassName='contents *:col-start-1'
          placeholder={t('detailsPlaceholder')}
          maxLength={MAX_NOTE}
          value={content}
          onChange={(e) => onContentChange(e.target.value)}
        />
      </div>
    </>
  )
}
