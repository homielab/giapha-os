'use client'

import { m } from 'framer-motion'
import { ArrowLeft, Info, Mail, ShieldAlert } from 'lucide-react'
import Link from 'next/link'

import Footer from '@/components/Footer'
import LanguageSwitcher from '@/components/LanguageSwitcher'
import { useI18n } from '@/lib/i18n/useI18n'

interface AboutContentProps {
  siteName: string
}

export default function AboutContent({ siteName }: AboutContentProps) {
  const { t } = useI18n()

  return (
    <div className='relative flex min-h-screen flex-col bg-canvas'>
      <div className='pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,#80808008_1px,transparent_1px),linear-gradient(to_bottom,#80808008_1px,transparent_1px)] bg-size-[24px_24px]'></div>

      <div className='absolute top-6 right-6 z-20'>
        <LanguageSwitcher />
      </div>

      <Link
        href='/dashboard'
        className='vui-btn absolute top-6 left-6 z-20'
        data-variant='secondary'>
        <ArrowLeft className='size-4 transition-transform group-hover:-translate-x-1' />
        {t('back')}
      </Link>

      <div className='relative z-10 mb-10 flex w-full flex-1 flex-col items-center justify-center px-4 py-20'>
        <m.div
          initial={{ opacity: 0, scale: 0.98, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          className='w-full max-w-3xl'>
          <div className='mt-6 mb-8 rounded-lg border border-line bg-raised p-8 sm:p-12'>
            <div className='mb-6 flex items-center gap-3'>
              <div className='rounded-lg bg-primary-soft/50 p-3 text-primary'>
                <Info className='size-6' />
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
                <div className='rounded-lg bg-danger-soft p-2.5 text-danger'>
                  <ShieldAlert className='size-5' />
                </div>
                <h2 className='text-xl font-semibold text-ink'>
                  {t('privacyTitle')}
                </h2>
              </div>

              <div className='rounded-lg border border-line bg-canvas p-6 text-sm leading-relaxed'>
                <p className='mb-4 inline-block rounded-md border border-line bg-raised px-3 py-2 font-medium text-ink'>
                  {t('sourceOnly')}
                </p>

                <ul className='list-disc space-y-4 pl-5 text-ink-muted'>
                  <li>
                    <strong className='text-ink'>{t('selfHostedTitle')}</strong>{' '}
                    {t('selfHostedText')}
                  </li>
                  <li>
                    <strong className='text-ink'>{t('noDataTitle')}</strong>{' '}
                    {t('noDataText')}
                  </li>
                  <li>
                    <strong className='text-ink'>
                      {t('dataControlTitle')}
                    </strong>{' '}
                    {t('dataControlText')}
                  </li>
                  <li>
                    <strong className='text-ink'>{t('demoTitle')}</strong>{' '}
                    {t('demoText')}
                  </li>
                </ul>
              </div>

              <div className='mt-8 mb-4 flex items-center gap-3 border-t border-line pt-8'>
                <div className='rounded-lg bg-info-soft p-2.5 text-info'>
                  <Mail className='size-5' />
                </div>
                <h2 className='text-xl font-semibold text-ink'>
                  {t('contactTitle')}
                </h2>
              </div>

              <p className='mb-8 text-sm leading-relaxed text-ink-muted'>
                {t('contactText')}
                {` `}
                <a
                  href='mailto:giaphaos@homielab.com'
                  className='mt-2 inline-flex items-center gap-1.5 font-medium text-primary transition-colors hover:text-primary'>
                  giaphaos@homielab.com
                </a>
              </p>
            </div>
          </div>
        </m.div>
      </div>
      <Footer className='relative z-10 border-none bg-transparent' />
    </div>
  )
}
