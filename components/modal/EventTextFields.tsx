'use client'

import { AlignLeftIcon, MapPinIcon } from '@homielab/vui-react/icons'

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
      <div className='vui-field'>
        <label htmlFor='custom-event-location' className='vui-label'>
          {t('location')}
        </label>
        <div className='relative'>
          <MapPinIcon
            className='pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-muted'
            aria-hidden='true'
          />
          <input
            id='custom-event-location'
            type='text'
            className='vui-input w-full pl-9'
            placeholder={t('locationPlaceholder')}
            maxLength={MAX_NOTE}
            value={location}
            onChange={(e) => onLocationChange(e.target.value)}
          />
        </div>
      </div>

      <div className='vui-field'>
        <label htmlFor='custom-event-details' className='vui-label'>
          {t('details')}
        </label>
        <div className='relative'>
          <AlignLeftIcon
            className='pointer-events-none absolute top-3 left-3 size-4 text-ink-muted'
            aria-hidden='true'
          />
          <textarea
            id='custom-event-details'
            rows={3}
            className='vui-input custom-scrollbar w-full resize-none py-2 pl-9'
            placeholder={t('detailsPlaceholder')}
            maxLength={MAX_NOTE}
            value={content}
            onChange={(e) => onContentChange(e.target.value)}
          />
        </div>
      </div>
    </>
  )
}
