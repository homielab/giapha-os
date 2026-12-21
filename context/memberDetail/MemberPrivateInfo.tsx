'use client'

import { m } from 'framer-motion'
import { Briefcase, Lock, MapPin, Phone } from 'lucide-react'

import { itemVariants } from '@/context/memberDetail/memberDetailShared'
import { useI18n } from '@/lib/i18n/useI18n'

interface MemberPrivateInfoProps {
  isAdmin: boolean
  fullPerson: Record<string, unknown>
}

export default function MemberPrivateInfo({
  isAdmin,
  fullPerson
}: MemberPrivateInfoProps) {
  const { t } = useI18n()
  return (
    <m.div variants={itemVariants}>
      {isAdmin ? (
        <div className='rounded-lg border border-line bg-raised p-5 sm:p-6'>
          <h3 className='mb-4 flex items-center gap-2 border-b border-line pb-3 text-base font-semibold text-ink'>
            <Lock className='size-4 text-primary' aria-hidden='true' />
            {t('contactInfo')}
          </h3>
          <dl className='space-y-4 text-sm'>
            <div>
              <dt className='mb-1 flex items-center gap-1.5 text-sm font-medium text-ink-muted'>
                <Phone className='size-3.5' aria-hidden='true' />{' '}
                {t('phoneNumber')}
              </dt>
              <dd className='rounded-md bg-sunken px-3 py-2 font-medium text-ink'>
                {(fullPerson.phone_number as string) || (
                  <span className='font-normal text-ink-muted'>
                    {t('notUpdated')}
                  </span>
                )}
              </dd>
            </div>
            <div>
              <dt className='mb-1 flex items-center gap-1.5 text-sm font-medium text-ink-muted'>
                <Briefcase className='size-3.5' aria-hidden='true' />{' '}
                {t('occupation')}
              </dt>
              <dd className='rounded-md bg-sunken px-3 py-2 font-medium text-ink'>
                {(fullPerson.occupation as string) || (
                  <span className='font-normal text-ink-muted'>
                    {t('notUpdated')}
                  </span>
                )}
              </dd>
            </div>
            <div>
              <dt className='mb-1 flex items-center gap-1.5 text-sm font-medium text-ink-muted'>
                <MapPin className='size-3.5' aria-hidden='true' />{' '}
                {t('currentResidence')}
              </dt>
              <dd className='rounded-md bg-sunken px-3 py-2 font-medium text-ink'>
                {(fullPerson.current_residence as string) || (
                  <span className='font-normal text-ink-muted'>
                    {t('notUpdated')}
                  </span>
                )}
              </dd>
            </div>
          </dl>
        </div>
      ) : (
        <div className='flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-line bg-sunken p-5 text-center'>
          <Lock className='size-4 text-ink-muted' aria-hidden='true' />
          <p className='text-sm font-medium text-ink-muted'>
            {t('contactAdminOnly')}
          </p>
        </div>
      )}
    </m.div>
  )
}
