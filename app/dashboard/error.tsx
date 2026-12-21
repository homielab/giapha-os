'use client'

import { AlertCircle, RotateCcw } from 'lucide-react'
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
      <div className='w-full max-w-md rounded-lg border border-line bg-raised p-8 text-center'>
        <div className='mx-auto mb-4 flex size-14 items-center justify-center rounded-full bg-danger-soft text-danger'>
          <AlertCircle className='size-7' aria-hidden='true' />
        </div>
        <h2 className='mb-2 font-display text-xl font-semibold text-ink'>
          {t('pageErrorTitle')}
        </h2>
        <p className='text-sm text-ink-muted'>{t('pageErrorDescription')}</p>
        <div className='mt-6 flex flex-wrap justify-center gap-3'>
          <button
            type='button'
            onClick={reset}
            className='vui-btn'
            data-variant='primary'>
            <RotateCcw className='size-4' aria-hidden='true' />
            {t('tryAgain')}
          </button>
          <Link href='/dashboard' className='vui-btn' data-variant='secondary'>
            {t('home')}
          </Link>
        </div>
      </div>
    </main>
  )
}
