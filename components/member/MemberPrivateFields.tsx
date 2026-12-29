'use client'

import { BriefcaseIcon, MapPinIcon, PhoneIcon } from '@homielab/vui-react/icons'

import { DeceasedPhoneWarning } from '@/components/member/MemberDeathFields'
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
        <span className='vui-tag font-sans' data-tone='primary'>
          {t('adminOnly')}
        </span>
      }>
      {locked && (
        <div role='alert' className='vui-alert mb-4' data-tone='danger'>
          <p className='vui-alert-text'>{t('privateLoadFailed')}</p>
        </div>
      )}
      <div className='grid grid-cols-1 gap-6 md:grid-cols-2'>
        <div className='vui-field'>
          <label
            htmlFor='member-phone'
            className='vui-label flex items-center gap-1.5'>
            <PhoneIcon className='size-4 text-ink-muted' aria-hidden='true' />{' '}
            {t('phone')}
          </label>
          <input
            id='member-phone'
            type='tel'
            maxLength={MAX_PRIVATE}
            value={phoneNumber}
            onChange={(e) => onPhoneNumberChange(e.target.value)}
            disabled={isDeceased || locked}
            placeholder={t('phonePlaceholder')}
            aria-describedby={
              isDeceased && !locked ? 'member-phone-hint' : undefined
            }
            className='vui-input w-full'
          />
          {isDeceased && !locked && <DeceasedPhoneWarning />}
        </div>

        <div className='vui-field'>
          <label
            htmlFor='member-occupation'
            className='vui-label flex items-center gap-1.5'>
            <BriefcaseIcon
              className='size-4 text-ink-muted'
              aria-hidden='true'
            />{' '}
            {t('occupation')}
          </label>
          <input
            id='member-occupation'
            type='text'
            maxLength={MAX_PRIVATE}
            value={occupation}
            onChange={(e) => onOccupationChange(e.target.value)}
            disabled={locked}
            placeholder={t('occupationPlaceholder')}
            className='vui-input w-full'
          />
        </div>

        <div className='vui-field md:col-span-2'>
          <label
            htmlFor='member-residence'
            className='vui-label flex items-center gap-1.5'>
            <MapPinIcon className='size-4 text-ink-muted' aria-hidden='true' />{' '}
            {t('residence')}
          </label>
          <input
            id='member-residence'
            type='text'
            maxLength={MAX_PRIVATE}
            value={currentResidence}
            onChange={(e) => onCurrentResidenceChange(e.target.value)}
            disabled={locked}
            placeholder={t('residencePlaceholder')}
            className='vui-input w-full'
          />
        </div>
      </div>
    </MemberFormGroup>
  )
}
