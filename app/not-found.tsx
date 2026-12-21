import { FileQuestion } from 'lucide-react'
import Link from 'next/link'

import { getServerTranslations } from '@/lib/i18n/server'

export default async function NotFound() {
  const { t } = await getServerTranslations()

  return (
    <main className='flex min-h-screen flex-col items-center justify-center bg-canvas p-4'>
      <div className='w-full max-w-md rounded-lg border border-line bg-raised p-8 text-center'>
        <div className='mx-auto mb-4 flex size-14 items-center justify-center rounded-full bg-primary-soft text-primary'>
          <FileQuestion className='size-7' aria-hidden='true' />
        </div>
        <h1 className='mb-2 font-display text-title font-semibold text-ink'>
          {t('notFoundTitle')}
        </h1>
        <p className='text-sm text-ink-muted'>{t('notFoundDescription')}</p>
        <div className='mt-6 flex flex-wrap justify-center gap-3'>
          <Link href='/dashboard' className='vui-btn' data-variant='primary'>
            {t('dashboard')}
          </Link>
          <Link href='/' className='vui-btn' data-variant='secondary'>
            {t('home')}
          </Link>
        </div>
      </div>
    </main>
  )
}
