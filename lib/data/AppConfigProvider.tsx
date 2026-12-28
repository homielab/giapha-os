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
  /**
   * The data is on this device only, so the app reminds its user to back up and shows when
   * they last did. Not on the web: the family's server is backed up by whoever hosts it.
   */
  backupReminder: boolean
  /**
   * The app keeps several family trees and has a page to switch between them (`/trees`).
   * The web serves one family.
   */
  treesPage: boolean
  /**
   * The web has a page that sends its members to the app (`/dashboard/app`): where to get
   * it and this site's address. The app has no use for it.
   */
  useAppPage: boolean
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
