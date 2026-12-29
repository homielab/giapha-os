'use client'

import { Card } from '@homielab/vui-react/card'
import {
  ArrowLeftIcon,
  InfoIcon,
  MailIcon,
  ShieldAlertIcon
} from '@homielab/vui-react/icons'
import { Link as VuiLink } from '@homielab/vui-react/link'
import { ThemeToggle } from '@homielab/vui-react/theme-toggle'
import { buttonProps, cx } from '@homielab/vui-react/vui'
import { m } from 'framer-motion'
import Link from 'next/link'

import AboutFeatures from '@/components/home/AboutFeatures'
import AboutPrivacy from '@/components/home/AboutPrivacy'
import Footer from '@/components/layout/Footer'
import LanguageSwitcher from '@/components/layout/LanguageSwitcher'
import TwoWays from '@/components/sources/TwoWays'
import { useI18n } from '@/lib/i18n/useI18n'

const backLink = buttonProps({ variant: 'secondary' })

interface AboutContentProps {
  siteName: string
  /**
   * The app says where its data is and has its start screen for the rest; the web says it
   * is self-hosted, explains the app and links to it.
   */
  inApp: boolean
}

export default function AboutContent({ siteName, inApp }: AboutContentProps) {
  const { t } = useI18n()

  return (
    <div className='relative flex min-h-screen flex-col bg-canvas'>
      <div className='absolute top-6 right-6 z-20 flex items-center gap-2'>
        <LanguageSwitcher />
        <ThemeToggle
          data-size={undefined}
          toDarkLabel={t('themeToDark')}
          toLightLabel={t('themeToLight')}
        />
      </div>

      <Link
        href='/dashboard'
        {...backLink}
        className={cx(backLink.className, 'absolute top-6 left-6 z-20')}>
        <ArrowLeftIcon className='size-4' aria-hidden='true' />
        {t('back')}
      </Link>

      <div className='relative z-10 mb-10 flex w-full flex-1 flex-col items-center justify-center px-4 py-20'>
        <m.div
          initial={{ opacity: 0, scale: 0.98, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          className='w-full max-w-3xl'>
          <Card role='none' className='mt-6 mb-8 *:block *:p-8 sm:*:p-12'>
            <div className='mb-6 flex items-center gap-3'>
              <div className='rounded-md bg-fill p-3 text-ink-muted'>
                <InfoIcon className='block size-6' aria-hidden='true' />
              </div>
              <h1 className='font-display text-title font-semibold text-ink'>
                {t('aboutTitle')}
              </h1>
            </div>

            <div className='max-w-none'>
              <p className='mb-8 text-sm leading-relaxed text-ink-muted'>
                {t('aboutDescription', { siteName })}
              </p>

              <div className='mt-8 mb-4 flex items-center gap-3 border-t border-line pt-8'>
                <div className='rounded-md bg-success-soft p-2.5 text-success'>
                  <ShieldAlertIcon
                    className='block size-5'
                    aria-hidden='true'
                  />
                </div>
                <h2 className='font-display text-heading font-semibold text-ink'>
                  {t('privacyTitle')}
                </h2>
              </div>

              <AboutPrivacy inApp={inApp} />

              <div className='mt-8 mb-4 flex items-center gap-3 border-t border-line pt-8'>
                <div className='rounded-md bg-info-soft p-2.5 text-info'>
                  <MailIcon className='block size-5' aria-hidden='true' />
                </div>
                <h2 className='font-display text-heading font-semibold text-ink'>
                  {t('contactTitle')}
                </h2>
              </div>

              <p className='mb-8 text-sm leading-relaxed text-ink-muted'>
                {t('contactText')}
                {` `}
                <VuiLink
                  href='mailto:giaphaos@homielab.com'
                  className='font-medium'>
                  giaphaos@homielab.com
                </VuiLink>
              </p>
            </div>
          </Card>
          {!inApp && <AboutFeatures />}
          {!inApp && <TwoWays />}
        </m.div>
      </div>
      <Footer className='relative z-10' />
    </div>
  )
}
