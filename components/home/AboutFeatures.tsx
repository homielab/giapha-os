'use client'

import { Card } from '@homielab/vui-react/card'
import {
  NetworkIcon,
  ShieldCheckIcon,
  UsersIcon
} from '@homielab/vui-react/icons'

import { useI18n } from '@/lib/i18n/useI18n'

/** What the software does, in three cards: part of the page about the software. */
export default function AboutFeatures() {
  const { t } = useI18n()
  const features = [
    {
      icon: UsersIcon,
      title: t('featureMembers'),
      text: t('featureMembersDescription')
    },
    {
      icon: NetworkIcon,
      title: t('featureTree'),
      text: t('featureTreeDescription')
    },
    {
      icon: ShieldCheckIcon,
      title: t('featureSecurity'),
      text: t('featureSecurityDescription')
    }
  ]
  return (
    <ul className='mb-8 grid grid-cols-1 gap-4 md:grid-cols-3'>
      {features.map(({ icon: Icon, title, text }) => (
        <li key={title}>
          <Card role='none' className='h-full *:items-start *:gap-3 *:p-6'>
            <Icon className='size-6 text-ink-muted' aria-hidden='true' />
            <h2 className='font-display text-heading font-semibold text-ink'>
              {title}
            </h2>
            <p className='text-sm leading-relaxed text-ink-muted'>{text}</p>
          </Card>
        </li>
      ))}
    </ul>
  )
}
