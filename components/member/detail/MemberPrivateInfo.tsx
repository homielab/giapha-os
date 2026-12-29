'use client'

import { Card } from '@homielab/vui-react/card'
import {
  BriefcaseIcon,
  LockIcon,
  MapPinIcon,
  PhoneIcon
} from '@homielab/vui-react/icons'
import { m } from 'framer-motion'

import { itemVariants } from '@/components/member/detail/memberDetailShared'
import { Person } from '@/core/types'
import { useI18n } from '@/lib/i18n/useI18n'

interface MemberPrivateInfoProps {
  isAdmin: boolean
  fullPerson: Person
}

export default function MemberPrivateInfo({
  isAdmin,
  fullPerson
}: MemberPrivateInfoProps) {
  const { t } = useI18n()
  return (
    <m.div variants={itemVariants}>
      {isAdmin ? (
        <Card role='none' className='*:block *:p-5 sm:*:p-6'>
          <h3 className='mb-4 flex items-center gap-2 border-b border-line pb-3 text-base font-semibold text-ink'>
            <LockIcon className='size-4 text-ink-muted' aria-hidden='true' />
            {t('contactInfo')}
          </h3>
          <dl className='space-y-4 text-sm'>
            <div>
              <dt className='mb-1 flex items-center gap-1.5 text-sm font-medium text-ink-muted'>
                <PhoneIcon className='size-3.5' aria-hidden='true' />{' '}
                {t('phoneNumber')}
              </dt>
              <dd className='rounded-md bg-ink/5 px-3 py-2 font-medium text-ink'>
                {fullPerson.phone_number || (
                  <span className='font-normal text-ink-muted'>
                    {t('notUpdated')}
                  </span>
                )}
              </dd>
            </div>
            <div>
              <dt className='mb-1 flex items-center gap-1.5 text-sm font-medium text-ink-muted'>
                <BriefcaseIcon className='size-3.5' aria-hidden='true' />{' '}
                {t('occupation')}
              </dt>
              <dd className='rounded-md bg-ink/5 px-3 py-2 font-medium text-ink'>
                {fullPerson.occupation || (
                  <span className='font-normal text-ink-muted'>
                    {t('notUpdated')}
                  </span>
                )}
              </dd>
            </div>
            <div>
              <dt className='mb-1 flex items-center gap-1.5 text-sm font-medium text-ink-muted'>
                <MapPinIcon className='size-3.5' aria-hidden='true' />{' '}
                {t('currentResidence')}
              </dt>
              <dd className='rounded-md bg-ink/5 px-3 py-2 font-medium text-ink'>
                {fullPerson.current_residence || (
                  <span className='font-normal text-ink-muted'>
                    {t('notUpdated')}
                  </span>
                )}
              </dd>
            </div>
          </dl>
        </Card>
      ) : (
        <div className='flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-line bg-ink/5 p-5 text-center'>
          <LockIcon className='size-4 text-ink-muted' aria-hidden='true' />
          <p className='text-sm font-medium text-ink-muted'>
            {t('contactAdminOnly')}
          </p>
        </div>
      )}
    </m.div>
  )
}
