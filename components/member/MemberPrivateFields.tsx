'use client'

import { Alert } from '@homielab/vui-react/alert'
import type { IconProps } from '@homielab/vui-react/icon'
import { BriefcaseIcon, MapPinIcon, PhoneIcon } from '@homielab/vui-react/icons'
import { Input } from '@homielab/vui-react/input'
import { Tag } from '@homielab/vui-react/tag'
import type { ComponentType, ReactNode } from 'react'

import MemberFormGroup from '@/components/member/MemberFormGroup'
import { MAX_PRIVATE } from '@/core/members/limits'
import { useI18n } from '@/lib/i18n/useI18n'

interface MemberPrivateFieldsProps {
  isDeceased: boolean
  heading: 'h2' | 'h3'
  /** The stored details could not be read: show them as unavailable. */
  locked?: boolean
  /** Open when the form opens: the member has private details, or they are locked. */
  defaultOpen: boolean
  phoneNumber: string
  onPhoneNumberChange: (value: string) => void
  occupation: string
  onOccupationChange: (value: string) => void
  currentResidence: string
  onCurrentResidenceChange: (value: string) => void
}

function IconLabel({
  icon: Icon,
  children
}: {
  icon: ComponentType<IconProps>
  children: ReactNode
}) {
  return (
    <span className='flex items-center gap-1.5'>
      <Icon className='size-4 text-ink-muted' aria-hidden='true' />
      {children}
    </span>
  )
}

export default function MemberPrivateFields({
  isDeceased,
  heading,
  locked = false,
  defaultOpen,
  phoneNumber,
  onPhoneNumberChange,
  occupation,
  onOccupationChange,
  currentResidence,
  onCurrentResidenceChange
}: MemberPrivateFieldsProps) {
  const { t } = useI18n()
  return (
    <MemberFormGroup
      title={t('privateInfo')}
      heading={heading}
      hint={t('memberGroupPrivateHint')}
      defaultOpen={defaultOpen}
      tag={
        <Tag tone='primary' className='font-sans'>
          {t('adminOnly')}
        </Tag>
      }>
      {locked && (
        <Alert tone='danger' live className='mb-4'>
          {t('privateLoadFailed')}
        </Alert>
      )}
      <div className='grid grid-cols-1 gap-6 md:grid-cols-2'>
        <Input
          id='member-phone'
          label={<IconLabel icon={PhoneIcon}>{t('phone')}</IconLabel>}
          type='tel'
          maxLength={MAX_PRIVATE}
          value={phoneNumber}
          onChange={(e) => onPhoneNumberChange(e.target.value)}
          placeholder={t('phonePlaceholder')}
          disabled={isDeceased || locked}
          hint={isDeceased && !locked ? t('deceasedPhone') : undefined}
        />

        <Input
          id='member-occupation'
          label={<IconLabel icon={BriefcaseIcon}>{t('occupation')}</IconLabel>}
          type='text'
          maxLength={MAX_PRIVATE}
          value={occupation}
          onChange={(e) => onOccupationChange(e.target.value)}
          placeholder={t('occupationPlaceholder')}
          disabled={locked}
        />

        <Input
          id='member-residence'
          label={<IconLabel icon={MapPinIcon}>{t('residence')}</IconLabel>}
          type='text'
          maxLength={MAX_PRIVATE}
          value={currentResidence}
          onChange={(e) => onCurrentResidenceChange(e.target.value)}
          placeholder={t('residencePlaceholder')}
          disabled={locked}
          fieldClassName='md:col-span-2'
        />
      </div>
    </MemberFormGroup>
  )
}
