'use client'

import { Alert } from '@homielab/vui-react/alert'
import { Button } from '@homielab/vui-react/button'
import { Spinner } from '@homielab/vui-react/spinner'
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
      <Alert tone='danger' live className='text-sm'>
        {t('dataAccessDenied')}
      </Alert>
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
      <p className='flex items-center gap-3 text-sm text-ink-muted'>
        <Spinner label={t('loading')} />
        <span aria-hidden='true'>{t('loading')}</span>
      </p>
    )

  // An empty list would look like "no users" (e.g. migration not applied yet),
  // so show the error with a retry instead.
  if ('failed' in loaded)
    return (
      <Alert
        tone='danger'
        live
        actions={
          <Button
            variant='secondary'
            size='sm'
            onClick={() => {
              setLoaded(null)
              setAttempt((count) => count + 1)
            }}>
            {t('tryAgain')}
          </Button>
        }>
        {t('manageUsersLoadError')}
      </Alert>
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
