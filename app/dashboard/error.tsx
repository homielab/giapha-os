'use client'

import { Button } from '@homielab/vui-react/button'
import { Card } from '@homielab/vui-react/card'
import { CircleAlertIcon, RotateCcwIcon } from '@homielab/vui-react/icons'
import { buttonProps } from '@homielab/vui-react/vui'
import Link from 'next/link'
import { useEffect } from 'react'

import { useI18n } from '@/lib/i18n/useI18n'

export default function DashboardError({
  error,
  reset
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  const { t } = useI18n()

  useEffect(() => {
    console.error('Dashboard error:', error)
  }, [error])

  return (
    <main className='flex flex-1 flex-col items-center justify-center p-4'>
      <Card role='none' className='w-full max-w-md text-center *:block *:p-8'>
        <div className='mx-auto mb-4 flex size-14 items-center justify-center rounded-full bg-danger-soft text-danger'>
          <CircleAlertIcon className='size-7' aria-hidden='true' />
        </div>
        <h2 className='mb-2 font-display text-xl font-semibold text-ink'>
          {t('pageErrorTitle')}
        </h2>
        <p className='text-sm text-ink-muted'>{t('pageErrorDescription')}</p>
        <div className='mt-6 flex flex-wrap justify-center gap-3'>
          <Button onClick={reset}>
            <RotateCcwIcon className='size-4' aria-hidden='true' />
            {t('tryAgain')}
          </Button>
          <Link href='/dashboard' {...buttonProps({ variant: 'secondary' })}>
            {t('home')}
          </Link>
        </div>
      </Card>
    </main>
  )
}
