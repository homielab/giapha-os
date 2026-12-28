'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useState, type ReactNode } from 'react'

import BackupNotice from '@/components/data/BackupNotice'
import DashboardFrame from '@/components/layout/DashboardFrame'
import LoadingComponent from '@/components/layout/LoadingComponent'
import { UserProvider } from '@/components/layout/UserProvider'
import { AppConfigProvider, type AppConfig } from '@/lib/data/AppConfigProvider'
import { ConnectorProvider } from '@/lib/data/ConnectorProvider'
import { useI18n } from '@/lib/i18n/useI18n'

import { noteChange } from './backupLog'
import { openSource, type Source } from './source'
import { currentTree, listTrees } from './trees'

/**
 * What the web's server layout does, done in the browser: opens the family tree in use,
 * asks it who is using the app and mounts the providers of the dashboard screens. With no
 * tree yet, or one that is gone, it goes to the start screen (`/trees`).
 */
export default function AppDashboard({
  siteName,
  shortName,
  children
}: {
  siteName: string
  shortName: string
  children: ReactNode
}) {
  const { locale } = useI18n()
  const [source, setSource] = useState<Source>()
  const [failure, setFailure] = useState<unknown>()
  const router = useRouter()

  useEffect(() => {
    let left = false
    const open = async () => {
      const tree = currentTree()
      const known = tree && (await listTrees()).some(({ id }) => id === tree)
      return known ? openSource(tree) : undefined
    }
    open().then(
      (opened) => {
        if (left) return
        if (opened) setSource(opened)
        else router.replace('/trees')
      },
      (error) => left || setFailure(error ?? new Error('no data source'))
    )
    return () => {
      left = true
    }
  }, [router])

  const config = useMemo<AppConfig | undefined>(() => {
    if (!source) return undefined
    const { user, profile } = source.session
    const isAdmin = profile?.is_active === true && profile.role === 'admin'
    return {
      siteName,
      shortName,
      locale,
      upgradePage: false,
      backupReminder: true,
      treesPage: true,
      useAppPage: false,
      session: {
        userId: user.id,
        isAdmin,
        isEditor:
          isAdmin || (profile?.is_active === true && profile.role === 'editor')
      }
    }
  }, [source, siteName, shortName, locale])

  // Nothing can be shown without the data: the app's error screen.
  if (failure !== undefined) throw failure
  if (!source || !config) {
    return (
      <div className='flex min-h-screen flex-col bg-canvas font-sans text-ink'>
        <LoadingComponent />
      </div>
    )
  }

  return (
    <AppConfigProvider value={config}>
      <ConnectorProvider connector={source.connector} onWrite={noteChange}>
        <UserProvider
          user={source.session.user}
          profile={source.session.profile}>
          <DashboardFrame>
            <BackupNotice />
            {children}
          </DashboardFrame>
        </UserProvider>
      </ConnectorProvider>
    </AppConfigProvider>
  )
}
