'use client'

import { m } from 'framer-motion'
import { ArrowLeft, Info, Mail, ShieldAlert } from 'lucide-react'
import Link from 'next/link'

import Footer from '@/components/layout/Footer'
import LanguageSwitcher from '@/components/layout/LanguageSwitcher'
import TwoWays from '@/components/sources/TwoWays'
import { ThemeToggle } from '@/components/ui/ThemeToggle'
import { useI18n } from '@/lib/i18n/useI18n'

interface AboutContentProps {
  siteName: string
  /** The web explains the app and links to it; the app's own start screen does that. */
  twoWays: boolean
}

export default function AboutContent({ siteName, twoWays }: AboutContentProps) {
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
        className='vui-btn absolute top-6 left-6 z-20'
        data-variant='secondary'>
        <ArrowLeft className='size-4' aria-hidden='true' />
        {t('back')}
      </Link>

      <div className='relative z-10 mb-10 flex w-full flex-1 flex-col items-center justify-center px-4 py-20'>
        <m.div
          initial={{ opacity: 0, scale: 0.98, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          className='w-full max-w-3xl'>
          <div className='vui-card mt-6 mb-8 p-8 sm:p-12'>
            <div className='mb-6 flex items-center gap-3'>
              <div className='rounded-md bg-primary-soft p-3 text-primary'>
                <Info className='size-6' aria-hidden='true' />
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
                  <ShieldAlert className='size-5' aria-hidden='true' />
                </div>
                <h2 className='font-display text-heading font-semibold text-ink'>
                  {t('privacyTitle')}
                </h2>
              </div>

              <div className='rounded-lg bg-fill p-6 text-sm leading-relaxed'>
                <p className='mb-4 inline-block rounded-md bg-raised px-3 py-2 font-medium text-ink'>
                  {t('sourceOnly')}
                </p>

                <ul className='list-disc space-y-4 pl-5 text-ink-muted'>
                  <li>
                    <strong className='font-medium text-ink'>
                      {t('selfHostedTitle')}
                    </strong>{' '}
                    {t('selfHostedText')}
                  </li>
                  <li>
                    <strong className='font-medium text-ink'>
                      {t('noDataTitle')}
                    </strong>{' '}
                    {t('noDataText')}
                  </li>
                  <li>
                    <strong className='font-medium text-ink'>
                      {t('dataControlTitle')}
                    </strong>{' '}
                    {t('dataControlText')}
                  </li>
                  <li>
                    <strong className='font-medium text-ink'>
                      {t('demoTitle')}
                    </strong>{' '}
                    {t('demoText')}
                  </li>
                </ul>
              </div>

              <div className='mt-8 mb-4 flex items-center gap-3 border-t border-line pt-8'>
                <div className='rounded-md bg-info-soft p-2.5 text-info'>
                  <Mail className='size-5' aria-hidden='true' />
                </div>
                <h2 className='font-display text-heading font-semibold text-ink'>
                  {t('contactTitle')}
                </h2>
              </div>

              <p className='mb-8 text-sm leading-relaxed text-ink-muted'>
                {t('contactText')}
                {` `}
                <a
                  href='mailto:giaphaos@homielab.com'
                  className='vui-link font-medium'>
                  giaphaos@homielab.com
                </a>
              </p>
            </div>
          </div>
          {twoWays && <TwoWays />}
        </m.div>
      </div>
      <Footer className='relative z-10' />
    </div>
  )
}
