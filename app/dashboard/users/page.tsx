import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'

import AdminUserList from '@/components/AdminUserList'
import { buttonProps } from '@/components/ui/vui'
import { getServerTranslations } from '@/lib/i18n/server'
import { AdminUserData } from '@/types'
import { getProfile, getSupabase } from '@/utils/supabase/queries'

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerTranslations()

  return { title: t('manageUsers') }
}

export default async function AdminUsersPage() {
  const [{ t }, profile] = await Promise.all([
    getServerTranslations(),
    getProfile()
  ])
  const isAdmin = profile?.role === 'admin' && profile.is_active

  if (!isAdmin) {
    redirect('/dashboard')
  }

  const supabase = await getSupabase()

  // Fetch users via RPC
  const { data: users, error } = await supabase.rpc('get_admin_users')

  // An empty list would look like "no users" (e.g. migration not applied yet),
  // so show the error with a retry instead.
  if (error) {
    console.error('Error fetching users:', error)
  }

  const typedUsers = (users ?? []) as AdminUserData[]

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
        {error ? (
          <div role='alert' className='vui-alert' data-tone='danger'>
            <p className='vui-alert-text'>{t('manageUsersLoadError')}</p>
            <div className='vui-alert-actions'>
              <Link
                href='/dashboard/users'
                {...buttonProps({ variant: 'secondary', size: 'sm' })}>
                {t('tryAgain')}
              </Link>
            </div>
          </div>
        ) : (
          <AdminUserList initialUsers={typedUsers} currentUserId={profile.id} />
        )}
      </div>
    </main>
  )
}
