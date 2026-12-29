import { Card } from '@homielab/vui-react/card'
import { LockIcon } from '@homielab/vui-react/icons'
import { ThemeToggle } from '@homielab/vui-react/theme-toggle'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import React from 'react'

import config from '@/app/config'
import DashboardFrame from '@/components/layout/DashboardFrame'
import Footer from '@/components/layout/Footer'
import LanguageSwitcher from '@/components/layout/LanguageSwitcher'
import LogoutButton from '@/components/layout/LogoutButton'
import { UserProvider } from '@/components/layout/UserProvider'
import { CloudConnectorProvider } from '@/connectors/cloud/CloudConnectorProvider'
import { getProfile, getUser } from '@/connectors/cloud/serverSession'
import { AppConfigProvider } from '@/lib/data/AppConfigProvider'
import { WEB_FEATURES } from '@/lib/data/appFeatures'
import { getServerTranslations } from '@/lib/i18n/server'

export default async function DashboardLayout({
  children
}: {
  children: React.ReactNode
}) {
  const [{ t, locale }, user] = await Promise.all([
    getServerTranslations(),
    getUser()
  ])

  if (!user) {
    redirect('/login')
  }

  const profile = await getProfile()

  if (!profile?.is_active) {
    return (
      <div className='flex min-h-screen flex-col bg-canvas font-sans text-ink'>
        <header className='sticky top-0 z-30 border-b border-line bg-raised'>
          <div className='mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8'>
            <div className='flex items-center gap-4'>
              <Link href='/' className='group flex items-center gap-2'>
                <h1 className='font-display text-xl font-semibold text-ink transition-colors group-hover:text-primary sm:text-2xl'>
                  {config.siteName}
                </h1>
              </Link>
            </div>
            <div className='flex items-center gap-3'>
              <LanguageSwitcher />
              <ThemeToggle
                data-size={undefined}
                toDarkLabel={t('themeToDark')}
                toLightLabel={t('themeToLight')}
              />
              <div className='w-32'>
                <CloudConnectorProvider>
                  <LogoutButton />
                </CloudConnectorProvider>
              </div>
            </div>
          </div>
        </header>
        <main className='flex flex-1 flex-col items-center justify-center p-4'>
          <Card
            role='none'
            className='w-full max-w-md text-center *:block *:p-8'>
            <div className='mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-accent-soft text-accent'>
              <LockIcon className='size-8' aria-hidden='true' />
            </div>
            <h2 className='mb-2 font-display text-title font-semibold text-ink'>
              {t('pendingTitle')}
            </h2>
            <p className='text-sm text-ink-muted'>{t('pendingDescription')}</p>
            <p className='mt-4 text-sm text-ink-muted italic'>
              {t('pendingNote')}
            </p>
          </Card>
        </main>
        <Footer className='mt-auto border-t border-line bg-raised' />
      </div>
    )
  }

  const isAdmin = profile.role === 'admin'
  return (
    // Read here, when the page is served: a Docker image is built without these names.
    <AppConfigProvider
      value={{
        siteName: config.siteName,
        shortName: config.shortName,
        locale,
        ...WEB_FEATURES,
        session: {
          userId: user.id,
          isAdmin,
          isEditor: isAdmin || profile.role === 'editor',
          isGuest: profile.is_guest === true
        }
      }}>
      <CloudConnectorProvider>
        <UserProvider
          user={{ id: user.id, email: user.email }}
          profile={profile}>
          <DashboardFrame>{children}</DashboardFrame>
        </UserProvider>
      </CloudConnectorProvider>
    </AppConfigProvider>
  )
}
