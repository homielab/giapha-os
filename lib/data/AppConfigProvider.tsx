'use client'

import { createContext, useContext, type ReactNode } from 'react'

import type { Locale } from '@/lib/i18n/locales'

/** What the screens know about the installation and who is using it. */
export interface AppConfig {
  /** The family's name for the site; read when the page is served, not when it is built. */
  siteName: string
  shortName: string
  locale: Locale
  /**
   * The administrator upgrades the database on `/dashboard/upgrade`, a page of the web's
   * server. The app has no such page: it upgrades the device's database when it opens it.
   */
  upgradePage: boolean
  session: {
    userId: string
    isAdmin: boolean
    /** Editors and admins change the family tree. */
    isEditor: boolean
  }
}

const AppConfigContext = createContext<AppConfig | null>(null)

/**
 * Mounted by whoever starts the app: the server layout on the web (environment and
 * signed-in user), the shell on a device.
 */
export function AppConfigProvider({
  value,
  children
}: {
  value: AppConfig
  children: ReactNode
}) {
  return (
    <AppConfigContext.Provider value={value}>
      {children}
    </AppConfigContext.Provider>
  )
}

export function useAppConfig(): AppConfig {
  const config = useContext(AppConfigContext)
  if (!config) throw new Error('No AppConfigProvider above this component')
  return config
}
