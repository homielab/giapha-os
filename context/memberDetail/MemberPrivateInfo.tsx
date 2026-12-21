'use client'

import { m } from 'framer-motion'
import { Briefcase, MapPin, Phone } from 'lucide-react'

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
        <div className='rounded-lg border border-line bg-canvas p-5 sm:p-6'>
          <h3 className='mb-4 flex items-center gap-2 border-b border-line pb-3 text-base font-semibold text-ink sm:text-base'>
            <span className='rounded-md border border-primary/30 bg-primary-soft/80 p-1.5 text-primary'>
              🔒
            </span>
            {t('contactInfo')}
          </h3>
          <dl className='space-y-4 text-sm sm:text-sm'>
            <div>
              <dt className='mb-1 flex items-center gap-1.5 text-sm font-medium text-ink-muted'>
                <Phone className='h-3.5 w-3.5' /> {t('phoneNumber')}
              </dt>
              <dd className='rounded-md border border-line bg-raised px-3 py-2 font-medium text-ink'>
                {(fullPerson.phone_number as string) || (
                  <span className='font-normal text-ink-muted'>
                    {t('notUpdated')}
                  </span>
                )}
              </dd>
            </div>
            <div>
              <dt className='mb-1 flex items-center gap-1.5 text-sm font-medium text-ink-muted'>
                <Briefcase className='h-3.5 w-3.5' /> {t('occupation')}
              </dt>
              <dd className='rounded-md border border-line bg-raised px-3 py-2 font-medium text-ink'>
                {(fullPerson.occupation as string) || (
                  <span className='font-normal text-ink-muted'>
                    {t('notUpdated')}
                  </span>
                )}
              </dd>
            </div>
            <div>
              <dt className='mb-1 flex items-center gap-1.5 text-sm font-medium text-ink-muted'>
                <MapPin className='h-3.5 w-3.5' /> {t('currentResidence')}
              </dt>
              <dd className='rounded-md border border-line bg-raised px-3 py-2 font-medium text-ink'>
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
        <div className='flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-line bg-canvas/50 p-5 text-center'>
          <span className='text-sm opacity-50'>🔒</span>
          <p className='text-sm font-medium text-ink-muted'>
            {t('contactAdminOnly')}
          </p>
        </div>
      )}
    </m.div>
  )
}
