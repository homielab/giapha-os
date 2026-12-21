'use client'

import { m } from 'framer-motion'
import { Briefcase, Lock, MapPin, Phone } from 'lucide-react'

import { DeceasedPhoneWarning } from '@/components/member/MemberDeathFields'
import { formSectionVariants } from '@/components/member/memberFormStyles'
import { useI18n } from '@/lib/i18n/useI18n'
import { MAX_PRIVATE } from '@/utils/limits'

interface MemberPrivateFieldsProps {
  isDeceased: boolean
  /** The stored details could not be read: show them as unavailable. */
  locked?: boolean
  phoneNumber: string
  onPhoneNumberChange: (value: string) => void
  occupation: string
  onOccupationChange: (value: string) => void
  currentResidence: string
  onCurrentResidenceChange: (value: string) => void
}

export default function MemberPrivateFields({
  isDeceased,
  locked = false,
  phoneNumber,
  onPhoneNumberChange,
  occupation,
  onOccupationChange,
  currentResidence,
  onCurrentResidenceChange
}: MemberPrivateFieldsProps) {
  const { t } = useI18n()
  return (
    <m.div
      variants={formSectionVariants}
      initial='hidden'
      animate='show'
      transition={{ delay: 0.1 }}
      className='rounded-lg border border-line bg-raised p-5 sm:p-8'>
      <h3 className='mb-6 flex items-center gap-2 border-b border-line pb-4 font-display text-lg font-semibold text-ink sm:text-xl'>
        <Lock className='size-5 text-primary' aria-hidden='true' />
        <span>{t('privateInfo')}</span>
        <span className='vui-tag ml-auto font-sans sm:ml-2' data-tone='primary'>
          {t('adminOnly')}
        </span>
      </h3>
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
            <Phone className='size-4 text-ink-muted' aria-hidden='true' />{' '}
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
            <Briefcase className='size-4 text-ink-muted' aria-hidden='true' />{' '}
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
            <MapPin className='size-4 text-ink-muted' aria-hidden='true' />{' '}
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
    </m.div>
  )
}
