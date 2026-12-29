'use client'

import { Card } from '@homielab/vui-react/card'
import { ClockIcon } from '@homielab/vui-react/icons'
import { buttonProps } from '@homielab/vui-react/vui'
import Link from 'next/link'

import LogoutButton from '@/components/layout/LogoutButton'
import { useI18n } from '@/lib/i18n/useI18n'

/**
 * What an account still waiting for the administrator's approval sees in the app, in
 * place of the dashboard: the same message as on the family's website. Mounted below the
 * site's data source, which the sign-out button needs.
 */
export default function PendingAccount({ siteName }: { siteName: string }) {
  const { t } = useI18n()
  return (
    <div className='flex min-h-screen flex-col bg-canvas font-sans text-ink'>
      <main className='flex flex-1 flex-col items-center justify-center p-4'>
        <Card role='none' className='w-full max-w-md text-center *:block *:p-8'>
          <div className='mx-auto mb-4 flex size-16 items-center justify-center rounded-full bg-accent-soft text-accent'>
            <ClockIcon className='size-8' aria-hidden='true' />
          </div>
          <p className='mb-1 text-sm font-medium break-words text-ink-muted'>
            {siteName}
          </p>
          <h1 className='mb-2 font-display text-title font-semibold text-ink'>
            {t('pendingTitle')}
          </h1>
          <p className='text-sm text-ink-muted'>{t('pendingDescription')}</p>
          <p className='mt-4 text-sm text-ink-muted italic'>
            {t('pendingNote')}
          </p>
          <div className='mt-6 flex flex-wrap items-start justify-center gap-2'>
            <Link href='/trees' {...buttonProps({ variant: 'secondary' })}>
              {t('myTreesTitle')}
            </Link>
            <div>
              <LogoutButton className='vui-btn' />
            </div>
          </div>
        </Card>
      </main>
    </div>
  )
}
