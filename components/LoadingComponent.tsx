'use client'

import { useI18n } from '@/lib/i18n/useI18n'

export default function LoadingComponent() {
  const { t } = useI18n()
  return (
    <main className='mx-auto flex max-w-5xl flex-1 flex-col items-center justify-center overflow-auto p-4'>
      <div className='flex flex-col items-center justify-center space-y-4'>
        <span
          className='vui-spinner text-primary'
          data-size='lg'
          aria-hidden='true'
        />
        <p role='status' className='text-sm font-medium text-ink-muted'>
          {t('loadingFamilyTree')}
        </p>
      </div>
    </main>
  )
}
