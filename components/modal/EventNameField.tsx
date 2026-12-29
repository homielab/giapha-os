'use client'

import { Input } from '@homielab/vui-react/input'

import { MAX_NAME } from '@/core/members/limits'
import { useI18n } from '@/lib/i18n/useI18n'

interface EventNameFieldProps {
  name: string
  onNameChange: (value: string) => void
}

export default function EventNameField({
  name,
  onNameChange
}: EventNameFieldProps) {
  const { t } = useI18n()
  return (
    <Input
      id='custom-event-name'
      label={t('eventName')}
      required
      type='text'
      placeholder={t('eventNamePlaceholder')}
      maxLength={MAX_NAME}
      value={name}
      onChange={(e) => onNameChange(e.target.value)}
    />
  )
}
