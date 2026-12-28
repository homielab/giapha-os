'use client'

import { m, Variants } from 'framer-motion'
import { ArrowRight, Network, ShieldCheck, Sparkles, Users } from 'lucide-react'
import Link from 'next/link'

import TwoWays from '@/components/sources/TwoWays'
import { buttonProps } from '@/components/ui/vui'
import { useI18n } from '@/lib/i18n/useI18n'

const fadeIn: Variants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.8, ease: [0.25, 0.46, 0.45, 0.94] }
  }
}

const staggerContainer: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.15, delayChildren: 0.1 }
  }
}

interface LandingHeroProps {
  siteName: string
}

export default function LandingHero({ siteName }: LandingHeroProps) {
  const { t } = useI18n()
  const features = [
    {
      icon: <Users className='size-6 text-ink-muted' aria-hidden='true' />,
      title: t('featureMembers'),
      desc: t('featureMembersDescription')
    },
    {
      icon: <Network className='size-6 text-ink-muted' aria-hidden='true' />,
      title: t('featureTree'),
      desc: t('featureTreeDescription')
    },
    {
      icon: (
        <ShieldCheck className='size-6 text-ink-muted' aria-hidden='true' />
      ),
      title: t('featureSecurity'),
      desc: t('featureSecurityDescription')
    }
  ]

  return (
    <m.div
      className='w-full max-w-6xl space-y-20'
      initial='hidden'
      animate='visible'
      variants={staggerContainer}>
      <m.div
        className='flex max-w-md flex-col items-start gap-6 lg:max-w-lg'
        variants={fadeIn}>
        <p className='vui-tag gap-1.5' data-tone='primary'>
          <Sparkles className='size-3.5' aria-hidden='true' />
          {t('landingBadge')}
        </p>

        <h1 className='font-display text-display-xl font-semibold text-ink'>
          {siteName}
        </h1>

        <p className='text-sm leading-relaxed text-ink-muted'>
          {t('landingDescription')}
        </p>

        <Link
          href='/login'
          {...buttonProps({ size: 'lg' })}
          className='vui-btn mt-2 w-full sm:w-auto'>
          {t('landingCta')}
          <ArrowRight className='size-5' aria-hidden='true' />
        </Link>
      </m.div>

      <m.ul
        className='grid grid-cols-1 gap-4 md:grid-cols-3'
        variants={staggerContainer}>
        {features.map((feature) => (
          <m.li
            key={feature.title}
            variants={fadeIn}
            className='vui-card flex flex-col items-start gap-3 p-6'>
            {feature.icon}
            <h2 className='font-display text-heading font-semibold text-ink'>
              {feature.title}
            </h2>
            <p className='text-sm leading-relaxed text-ink-muted'>
              {feature.desc}
            </p>
          </m.li>
        ))}
      </m.ul>

      <m.div className='max-w-3xl' variants={fadeIn}>
        <TwoWays />
      </m.div>
    </m.div>
  )
}
