'use client'

import { Loader2 } from 'lucide-react'

import { useI18n } from '@/lib/i18n/useI18n'

export default function LoadingComponent() {
  const { t } = useI18n()
  return (
    <main className='mx-auto flex max-w-5xl flex-1 flex-col items-center justify-center overflow-auto bg-canvas/50 p-4'>
      <div className='flex flex-col items-center justify-center space-y-4'>
        <div className='relative'>
          <div className='absolute inset-0 animate-pulse rounded-full bg-primary-soft/50 blur-xl'></div>
          <div className='relative rounded-lg border border-line bg-raised p-4'>
            <Loader2 className='size-8 animate-spin text-primary' />
          </div>
        </div>
        <p className='animate-pulse font-medium text-ink-muted'>
          {t('loadingFamilyTree')}
        </p>
      </div>
    </main>
  )
}
