'use client'

import { useEffect, useMemo, useState, type ReactNode } from 'react'

import DashboardFrame from '@/components/layout/DashboardFrame'
import LoadingComponent from '@/components/layout/LoadingComponent'
import { UserProvider } from '@/components/layout/UserProvider'
import { AppConfigProvider, type AppConfig } from '@/lib/data/AppConfigProvider'
import { ConnectorProvider } from '@/lib/data/ConnectorProvider'
import { useI18n } from '@/lib/i18n/useI18n'

import { openSource, type Source } from './source'

/**
 * What the web's server layout does, done in the browser: opens the data source, asks it
 * who is using the app and mounts the providers of the dashboard screens.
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

  useEffect(() => {
    let left = false
    openSource().then(
      (opened) => left || setSource(opened),
      (error) => left || setFailure(error ?? new Error('no data source'))
    )
    return () => {
      left = true
    }
  }, [])

  const config = useMemo<AppConfig | undefined>(() => {
    if (!source) return undefined
    const { user, profile } = source.session
    const isAdmin = profile?.is_active === true && profile.role === 'admin'
    return {
      siteName,
      shortName,
      locale,
      upgradePage: false,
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
      <ConnectorProvider connector={source.connector}>
        <UserProvider
          user={source.session.user}
          profile={source.session.profile}>
          <DashboardFrame>{children}</DashboardFrame>
        </UserProvider>
      </ConnectorProvider>
    </AppConfigProvider>
  )
}
