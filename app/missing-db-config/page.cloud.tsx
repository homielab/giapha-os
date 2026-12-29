'use client'

import { Card } from '@homielab/vui-react/card'
import {
  ArrowLeftIcon,
  DatabaseIcon,
  SettingsIcon,
  TerminalIcon
} from '@homielab/vui-react/icons'
import { Link as VuiLink } from '@homielab/vui-react/link'
import { ThemeToggle } from '@homielab/vui-react/theme-toggle'
import { buttonProps, cx } from '@homielab/vui-react/vui'
import { m } from 'framer-motion'
import Link from 'next/link'

import Footer from '@/components/layout/Footer'
import LanguageSwitcher from '@/components/layout/LanguageSwitcher'
import { useI18n } from '@/lib/i18n/useI18n'

const backLink = buttonProps({ variant: 'quiet' })

export default function MissingDBConfigPage() {
  const { t } = useI18n()

  return (
    <div className='relative flex min-h-screen flex-col overflow-hidden bg-canvas select-none'>
      <div className='absolute top-6 right-6 z-20 flex items-center gap-2'>
        <LanguageSwitcher />
        <ThemeToggle
          data-size={undefined}
          toDarkLabel={t('themeToDark')}
          toLightLabel={t('themeToLight')}
        />
      </div>

      <div className='relative z-10 flex w-full flex-1 items-center justify-center px-4 py-12'>
        <m.div
          className='w-full max-w-2xl'
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.5 }}>
          <Card role='none' className='*:block *:p-8 sm:*:p-10'>
            <div className='mb-6 flex items-center gap-4'>
              <div className='rounded-md bg-danger-soft p-4 text-danger'>
                <DatabaseIcon className='block size-8' aria-hidden='true' />
              </div>
              <div>
                <h2 className='font-display text-title font-semibold text-ink'>
                  {t('dbMissingTitle')}
                </h2>
                <p className='text-sm text-ink-muted'>
                  {t('dbMissingDescription')}
                </p>
              </div>
            </div>

            <div className='space-y-6'>
              <div className='rounded-lg border border-line p-6'>
                <h3 className='mb-4 flex items-center gap-2 text-base font-semibold text-ink'>
                  <SettingsIcon
                    className='size-5 text-ink-muted'
                    aria-hidden='true'
                  />
                  {t('troubleshooting')}
                </h3>

                <ol className='list-inside list-decimal space-y-4 text-sm text-ink-muted'>
                  <li className='leading-relaxed'>
                    {t('signInTo')}{' '}
                    <VuiLink
                      href='https://supabase.com/dashboard/project/_/settings/api-keys'
                      target='_blank'
                      rel='noopener noreferrer'
                      className='font-medium'>
                      Supabase Dashboard
                    </VuiLink>
                    .
                  </li>
                  <li className='leading-relaxed'>{t('getKeys')}</li>
                  <li className='leading-relaxed'>{t('createEnv')}</li>
                  <li className='leading-relaxed'>
                    {t('addConfig')}
                    <div className='mt-3 flex items-start gap-3 overflow-x-auto rounded-md bg-fill p-4 font-mono text-sm text-ink'>
                      <TerminalIcon
                        className='mt-0.5 size-5 shrink-0 text-ink-muted'
                        aria-hidden='true'
                      />
                      <pre>
                        <code>
                          {`NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY=your_supabase_anon_key`}
                        </code>
                      </pre>
                    </div>
                  </li>
                  <li className='leading-relaxed'>
                    {t('restartServer')} <code>npm run dev</code> (
                    {t('orBunDev')}
                    ).
                  </li>
                </ol>
              </div>

              <div className='flex justify-center pt-2'>
                <Link href='/' {...buttonProps()}>
                  {t('reloadAfterConfig')}
                </Link>
              </div>
            </div>
          </Card>
        </m.div>
      </div>

      <Link
        href='/'
        {...backLink}
        className={cx(backLink.className, 'absolute top-6 left-6 z-20')}>
        <ArrowLeftIcon className='size-4' aria-hidden='true' />
        {t('home')}
      </Link>

      <Footer className='mt-auto' />
    </div>
  )
}
