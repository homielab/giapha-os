'use client'

import { useEffect, useState } from 'react'

import AdminUserList from '@/components/admin/AdminUserList'
import GuestAccountCard from '@/components/admin/GuestAccountCard'
import type { Accounts } from '@/connectors'
import type { AdminUserData } from '@/core/types'
import { useAppConfig } from '@/lib/data/AppConfigProvider'
import { useConnector } from '@/lib/data/ConnectorProvider'
import { useI18n } from '@/lib/i18n/useI18n'

type Loaded = { users: AdminUserData[] } | { failed: true }

/**
 * The accounts of the people who may sign in, for administrators. Loaded and changed in
 * the browser; the data source refuses anyone else, whatever this screen shows.
 */
export default function UsersView() {
  const { t } = useI18n()
  const { session } = useAppConfig()
  const { accounts } = useConnector()

  if (!session.isAdmin || !accounts)
    return (
      <p role='alert' className='vui-alert text-sm' data-tone='danger'>
        {t('dataAccessDenied')}
      </p>
    )
  return <Users accounts={accounts} currentUserId={session.userId} />
}

function Users({
  accounts,
  currentUserId
}: {
  accounts: Accounts
  currentUserId: string
}) {
  const { t } = useI18n()
  const [attempt, setAttempt] = useState(0)
  const [loaded, setLoaded] = useState<Loaded | null>(null)

  useEffect(() => {
    let current = true
    accounts.list().then(
      (users) => current && setLoaded({ users }),
      (error: unknown) => {
        console.error('Error fetching users:', error)
        if (current) setLoaded({ failed: true })
      }
    )
    return () => {
      current = false
    }
  }, [accounts, attempt])

  if (!loaded)
    return (
      <p
        role='status'
        className='flex items-center gap-3 text-sm text-ink-muted'>
        <span className='vui-spinner text-primary' aria-hidden='true' />
        {t('loading')}
      </p>
    )

  // An empty list would look like "no users" (e.g. migration not applied yet),
  // so show the error with a retry instead.
  if ('failed' in loaded)
    return (
      <div role='alert' className='vui-alert' data-tone='danger'>
        <p className='vui-alert-text'>{t('manageUsersLoadError')}</p>
        <div className='vui-alert-actions'>
          <button
            type='button'
            className='vui-btn'
            data-variant='secondary'
            data-size='sm'
            onClick={() => {
              setLoaded(null)
              setAttempt((count) => count + 1)
            }}>
            {t('tryAgain')}
          </button>
        </div>
      </div>
    )

  return (
    <div className='space-y-10'>
      <AdminUserList
        accounts={accounts}
        initialUsers={loaded.users}
        currentUserId={currentUserId}
      />
      <GuestAccountCard accounts={accounts} />
    </div>
  )
}
