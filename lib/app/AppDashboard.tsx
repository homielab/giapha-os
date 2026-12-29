'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useState, type ReactNode } from 'react'

import BackupNotice from '@/components/data/BackupNotice'
import DashboardFrame from '@/components/layout/DashboardFrame'
import LoadingComponent from '@/components/layout/LoadingComponent'
import { UserProvider } from '@/components/layout/UserProvider'
import PendingAccount from '@/components/sources/PendingAccount'
import { AppConfigProvider, type AppConfig } from '@/lib/data/AppConfigProvider'
import { CLOUD_APP_FEATURES, LOCAL_APP_FEATURES } from '@/lib/data/appFeatures'
import { ConnectorProvider } from '@/lib/data/ConnectorProvider'
import SignedUrlRefresh from '@/lib/data/SignedUrlRefresh'
import { useI18n } from '@/lib/i18n/useI18n'

import { noteChange } from './backupLog'
import { dashboardNames } from './names'
import { connectPage, openCurrent, type Opened } from './openCurrent'

type Open = Extract<Opened, { kind: 'local' | 'cloud' }>

/**
 * What the web's server layout does, done in the browser: opens the family tree in use,
 * asks it who is using the app and mounts the providers of the dashboard screens. With no
 * tree yet, or one that is gone, it goes to the start screen (`/trees`).
 *
 * A family's own site is opened as the account signed in on this device, with the rights
 * the site gives it: nobody signed in goes to the site's connect screen, and an account
 * still waiting for approval sees the waiting message instead of the dashboard.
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
  const [open, setOpen] = useState<Open>()
  const [failure, setFailure] = useState<unknown>()
  const router = useRouter()

  useEffect(() => {
    let left = false
    openCurrent().then(
      (opened) => {
        if (left) return
        if (opened.kind === 'none') router.replace('/trees')
        else if (opened.kind === 'signIn') {
          router.replace(connectPage(opened.id))
        } else setOpen(opened)
      },
      (error) => left || setFailure(error ?? new Error('no data source'))
    )
    return () => {
      left = true
    }
  }, [router])

  const config = useMemo<AppConfig | undefined>(() => {
    if (!open) return undefined
    const { user, profile } = open.source.session
    const isAdmin = profile?.is_active === true && profile.role === 'admin'
    return {
      ...dashboardNames(
        { siteName, shortName },
        open.kind === 'cloud' ? open.cloud.name : undefined
      ),
      locale,
      ...(open.kind === 'cloud'
        ? { ...CLOUD_APP_FEATURES, signedOutPage: connectPage(open.cloud.id) }
        : LOCAL_APP_FEATURES),
      session: {
        userId: user.id,
        isAdmin,
        isEditor:
          isAdmin || (profile?.is_active === true && profile.role === 'editor'),
        isGuest: profile?.is_guest === true
      }
    }
  }, [open, siteName, shortName, locale])

  // Nothing can be shown without the data: the app's error screen.
  if (failure !== undefined) throw failure
  if (!open || !config) {
    return (
      <div className='flex min-h-screen flex-col bg-canvas font-sans text-ink'>
        <LoadingComponent />
      </div>
    )
  }

  const { connector, session } = open.source

  if (open.kind === 'cloud') {
    return (
      <AppConfigProvider value={config}>
        <ConnectorProvider connector={connector}>
          {session.profile?.is_active ? (
            <UserProvider user={session.user} profile={session.profile}>
              <DashboardFrame>
                <SignedUrlRefresh />
                {children}
              </DashboardFrame>
            </UserProvider>
          ) : (
            <PendingAccount siteName={config.siteName} />
          )}
        </ConnectorProvider>
      </AppConfigProvider>
    )
  }

  return (
    <AppConfigProvider value={config}>
      <ConnectorProvider connector={connector} onWrite={noteChange}>
        <UserProvider user={session.user} profile={session.profile}>
          <DashboardFrame>
            <BackupNotice />
            {children}
          </DashboardFrame>
        </UserProvider>
      </ConnectorProvider>
    </AppConfigProvider>
  )
}
