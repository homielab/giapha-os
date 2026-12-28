'use client'

import { useEffect, useMemo, useState, type ReactNode } from 'react'

import BackupNotice from '@/components/data/BackupNotice'
import DashboardFrame from '@/components/layout/DashboardFrame'
import LoadingComponent from '@/components/layout/LoadingComponent'
import { UserProvider } from '@/components/layout/UserProvider'
import { AppConfigProvider, type AppConfig } from '@/lib/data/AppConfigProvider'
import { ConnectorProvider } from '@/lib/data/ConnectorProvider'
import { useI18n } from '@/lib/i18n/useI18n'

import { noteChange } from './backupLog'
import { inShell, openLink } from './shell'
import { openSource, type Source } from './source'

/** In the desktop app a link to a website opens in the system's browser. */
function useWebLinksInBrowser() {
  useEffect(() => {
    if (!inShell()) return
    const onClick = (event: MouseEvent) => {
      const link =
        event.target instanceof Element ? event.target.closest('a') : null
      const href = link?.getAttribute('href')
      if (!href || !/^https?:\/\//i.test(href)) return
      event.preventDefault()
      void openLink(href)
    }
    document.addEventListener('click', onClick)
    return () => document.removeEventListener('click', onClick)
  }, [])
}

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
  useWebLinksInBrowser()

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
      backupReminder: true,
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
