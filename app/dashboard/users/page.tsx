import type { Metadata } from 'next'

import UsersView from '@/components/admin/UsersView'
import { getServerTranslations } from '@/lib/i18n/server'

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerTranslations()

  return { title: t('manageUsers') }
}

// The page loads and changes the accounts in the browser (components/admin/UsersView.tsx).
export default async function AdminUsersPage() {
  const { t } = await getServerTranslations()

  return (
    <main className='flex w-full flex-1 flex-col overflow-auto pt-8'>
      <div className='mx-auto w-full max-w-7xl px-4 pb-8 sm:px-6 lg:px-8'>
        <div className='mb-8 flex flex-col items-start justify-between sm:flex-row sm:items-center'>
          <div>
            <h1 className='font-display text-title font-semibold text-ink'>
              {t('manageUsers')}
            </h1>
            <p className='mt-2 text-sm text-ink-muted'>
              {t('manageUsersDescription')}
            </p>
          </div>
        </div>
        <UsersView />
      </div>
    </main>
  )
}
