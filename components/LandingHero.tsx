'use client'

import { m, Variants } from 'framer-motion'
import { ArrowRight, Network, ShieldCheck, Sparkles, Users } from 'lucide-react'
import Link from 'next/link'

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
      icon: <Users className='size-6 text-primary' />,
      title: t('featureMembers'),
      desc: t('featureMembersDescription')
    },
    {
      icon: <Network className='size-6 text-primary' />,
      title: t('featureTree'),
      desc: t('featureTreeDescription')
    },
    {
      icon: <ShieldCheck className='size-6 text-primary' />,
      title: t('featureSecurity'),
      desc: t('featureSecurityDescription')
    }
  ]

  return (
    <m.div
      className='relative z-10 w-full max-w-5xl space-y-12 text-center'
      initial='hidden'
      animate='visible'
      variants={staggerContainer}>
      <m.div
        className='flex flex-col items-center space-y-6 sm:space-y-8'
        variants={fadeIn}>
        <m.div
          whileHover={{ scale: 1.05 }}
          className='group relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-full border border-primary/30 bg-raised/60 px-4 py-2 text-sm font-medium text-primary'>
          <Sparkles className='size-4 text-primary' />
          {t('landingBadge')}
          <div className='absolute inset-0 -translate-x-full bg-linear-to-r from-transparent via-raised/50 to-transparent transition-transform duration-1000 ease-in-out group-hover:translate-x-full'></div>
        </m.div>

        <h1 className='max-w-4xl font-display text-5xl leading-[1.1] font-semibold text-ink sm:text-6xl md:text-7xl lg:text-[5rem]'>
          <span className='block'>{siteName}</span>
        </h1>

        <p className='mx-auto max-w-2xl text-sm leading-relaxed font-light text-ink-muted'>
          {t('landingDescription')}
        </p>
      </m.div>

      <m.div
        className='relative flex w-full flex-col items-center justify-center gap-4 px-4 pt-6 sm:flex-row sm:px-0'
        variants={fadeIn}>
        <div className='absolute top-1/2 left-1/2 z-0 hidden h-16 w-48 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/30 blur-2xl sm:block'></div>
        <Link
          href='/login'
          className='group relative inline-flex w-full items-center justify-center gap-2 overflow-hidden rounded-lg border border-ink bg-primary px-8 py-4 text-sm font-medium text-on-primary transition duration-300 hover:-translate-y-1 hover:border-ink hover:bg-ink active:translate-y-0 sm:w-auto sm:px-10 sm:py-5'>
          <span className='relative z-10 flex items-center gap-3'>
            {t('landingCta')}
            <ArrowRight className='size-5 transition-transform group-hover:translate-x-1.5' />
          </span>
        </Link>
      </m.div>

      <m.div
        className='relative mt-24 grid grid-cols-1 gap-6 border-t border-line text-left sm:gap-8 md:grid-cols-3'
        variants={staggerContainer}>
        {features.map((feature) => (
          <m.div
            key={feature.title}
            variants={fadeIn}
            whileHover={{ y: -5 }}
            className='group relative flex flex-col items-start overflow-hidden rounded-lg bg-raised p-8 shadow-sm'>
            <div className='absolute top-0 right-0 h-32 w-32 rounded-bl-[100px] bg-linear-to-br from-primary-soft/50 to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100'></div>
            <div className='relative z-10 mb-6 rounded-lg bg-raised p-3.5 shadow-sm ring-1 ring-line transition duration-300 group-hover:scale-110 group-hover:shadow-md'>
              {feature.icon}
            </div>
            <h2 className='relative z-10 mb-3 font-display text-xl font-semibold text-ink transition-colors group-hover:text-primary sm:text-2xl'>
              {feature.title}
            </h2>
            <p className='relative z-10 text-sm leading-relaxed text-ink-muted'>
              {feature.desc}
            </p>
          </m.div>
        ))}
      </m.div>
    </m.div>
  )
}
