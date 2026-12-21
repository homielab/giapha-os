'use client'

import { m } from 'framer-motion'
import { Briefcase, Lock, MapPin, Phone } from 'lucide-react'

import { DeceasedPhoneWarning } from '@/components/member/MemberDeathFields'
import {
  formSectionVariants,
  inputClasses
} from '@/components/member/memberFormStyles'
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
      className='relative overflow-hidden rounded-lg border border-primary/30 bg-linear-to-br from-primary-soft/80 to-canvas/80 p-5 sm:p-8'>
      {/* Decorative Background Icon */}
      <Lock className='absolute -right-6 -bottom-6 h-32 w-32 rotate-12 text-primary' />

      <h3 className='relative z-10 mb-6 flex items-center gap-2 border-b border-primary/30 pb-4 font-display text-lg font-semibold text-primary sm:text-xl'>
        <span className='rounded-md bg-primary-soft/80 p-1.5 text-primary shadow-sm'>
          <Lock className='size-4' />
        </span>
        <span>{t('privateInfo')}</span>
        <span className='ml-auto rounded-md border border-primary/30 bg-primary-soft/80 px-2.5 py-1 text-sm font-medium text-primary sm:ml-2'>
          {t('adminOnly')}
        </span>
      </h3>
      {locked && (
        <p
          role='alert'
          className='relative z-10 mb-4 rounded-md border border-danger/30 bg-danger-soft px-3 py-2 text-sm text-danger'>
          {t('privateLoadFailed')}
        </p>
      )}
      <div className='relative z-10 grid grid-cols-1 gap-6 md:grid-cols-2'>
        <div>
          <label
            htmlFor='member-phone'
            className='mb-1.5 flex items-center gap-1.5 text-sm font-medium text-primary'>
            <Phone className='size-4' /> {t('phone')}
          </label>
          <input
            id='member-phone'
            type='tel'
            maxLength={MAX_PRIVATE}
            value={phoneNumber}
            onChange={(e) => onPhoneNumberChange(e.target.value)}
            disabled={isDeceased || locked}
            placeholder={t('phonePlaceholder')}
            className={`${inputClasses} disabled:cursor-not-allowed disabled:bg-sunken disabled:text-ink-muted`}
          />
          {isDeceased && !locked && <DeceasedPhoneWarning />}
        </div>

        <div>
          <label
            htmlFor='member-occupation'
            className='mb-1.5 flex items-center gap-1.5 text-sm font-medium text-primary'>
            <Briefcase className='size-4' /> {t('occupation')}
          </label>
          <input
            id='member-occupation'
            type='text'
            maxLength={MAX_PRIVATE}
            value={occupation}
            onChange={(e) => onOccupationChange(e.target.value)}
            disabled={locked}
            placeholder={t('occupationPlaceholder')}
            className={`${inputClasses} disabled:cursor-not-allowed disabled:bg-sunken disabled:text-ink-muted`}
          />
        </div>

        <div className='md:col-span-2'>
          <label
            htmlFor='member-residence'
            className='mb-1.5 flex items-center gap-1.5 text-sm font-medium text-primary'>
            <MapPin className='size-4' /> {t('residence')}
          </label>
          <input
            id='member-residence'
            type='text'
            maxLength={MAX_PRIVATE}
            value={currentResidence}
            onChange={(e) => onCurrentResidenceChange(e.target.value)}
            disabled={locked}
            placeholder={t('residencePlaceholder')}
            className={`${inputClasses} disabled:cursor-not-allowed disabled:bg-sunken disabled:text-ink-muted`}
          />
        </div>
      </div>
    </m.div>
  )
}
