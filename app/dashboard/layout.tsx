import Link from 'next/link'
import { redirect } from 'next/navigation'
import React from 'react'

import config from '@/app/config'
import DashboardHeader from '@/components/DashboardHeader'
import Footer from '@/components/Footer'
import LanguageSwitcher from '@/components/LanguageSwitcher'
import LogoutButton from '@/components/LogoutButton'
import { ThemeToggle } from '@/components/ui/theme-toggle'
import { UserProvider } from '@/components/UserProvider'
import { CloudConnectorProvider } from '@/connectors/cloud/CloudConnectorProvider'
import { getProfile, getUser } from '@/connectors/cloud/serverSession'
import { AppConfigProvider } from '@/lib/data/AppConfigProvider'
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
          <div className='vui-card w-full max-w-md p-8 text-center'>
            <div className='mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-accent-soft text-accent'>
              <svg
                aria-hidden='true'
                className='size-8'
                fill='none'
                stroke='currentColor'
                viewBox='0 0 24 24'>
                <path
                  strokeLinecap='round'
                  strokeLinejoin='round'
                  strokeWidth={2}
                  d='M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z'
                />
              </svg>
            </div>
            <h2 className='mb-2 font-display text-title font-semibold text-ink'>
              {t('pendingTitle')}
            </h2>
            <p className='text-sm text-ink-muted'>{t('pendingDescription')}</p>
            <p className='mt-4 text-sm text-ink-muted italic'>
              {t('pendingNote')}
            </p>
          </div>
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
        session: {
          userId: user.id,
          isAdmin,
          isEditor: isAdmin || profile.role === 'editor'
        }
      }}>
      <CloudConnectorProvider>
        <UserProvider
          user={{ id: user.id, email: user.email }}
          profile={profile}>
          <div className='flex min-h-screen flex-col bg-canvas font-sans text-ink print:bg-transparent'>
            <DashboardHeader />
            {children}
            <Footer
              className='mt-auto border-t border-line bg-raised'
              showDisclaimer={true}
            />
          </div>
        </UserProvider>
      </CloudConnectorProvider>
    </AppConfigProvider>
  )
}
