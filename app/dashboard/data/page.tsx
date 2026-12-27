import type { Metadata } from 'next'

import DataView from '@/components/DataView'
import { getServerTranslations } from '@/lib/i18n/server'

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerTranslations()

  return { title: t('backupTitle') }
}

// The page loads and writes its data in the browser (components/DataView.tsx).
export default async function DataManagementPage() {
  const { t } = await getServerTranslations()

  return (
    <main className='flex w-full flex-1 flex-col overflow-auto pt-8'>
      <div className='mx-auto w-full max-w-7xl px-4 pb-8 sm:px-6 lg:px-8'>
        <div className='mb-8 flex flex-col items-start justify-between sm:flex-row sm:items-center'>
          <div>
            <h1 className='font-display text-title font-semibold text-ink'>
              {t('backupTitle')}
            </h1>
            <p className='mt-2 max-w-2xl text-sm text-ink-muted'>
              {t('backupDescription')}
            </p>
          </div>
        </div>

        <DataView />
      </div>
    </main>
  )
}
