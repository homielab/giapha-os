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
  /**
   * People sign in to the data source: there is a sign-out button and a page to manage
   * users. A family tree on the device has one fixed user and neither of them.
   */
  accounts: boolean
  /**
   * The web's server hands out a member's photo at `/api/avatar` when the page holds no
   * address for it. The app has no server: a photo without an address shows the placeholder.
   */
  avatarRoute: boolean
  /**
   * Where signing out leads. Not set: `/login`, the web's page. The app connected to a
   * family's site has its own sign-in screen.
   */
  signedOutPage?: string
  session: {
    userId: string
    isAdmin: boolean
    /** Editors and admins change the family tree. */
    isEditor: boolean
  }
}

/** What differs between the web and the app, apart from who is using it. */
export type AppFeatures = Pick<
  AppConfig,
  | 'upgradePage'
  | 'backupReminder'
  | 'treesPage'
  | 'useAppPage'
  | 'accounts'
  | 'avatarRoute'
>

/** The web: a family's own server, with accounts. */
export const WEB_FEATURES: AppFeatures = {
  upgradePage: true,
  backupReminder: false,
  treesPage: false,
  useAppPage: true,
  accounts: true,
  avatarRoute: true
}

/** The app with a family tree on the device. */
export const LOCAL_APP_FEATURES: AppFeatures = {
  upgradePage: false,
  backupReminder: true,
  treesPage: true,
  useAppPage: false,
  accounts: false,
  avatarRoute: false
}

/**
 * The app connected to a family's own site: accounts as on the web, but no server of its
 * own, so no page of the web's server and no `/api/avatar`. The site's administrator
 * upgrades and backs up on the web.
 */
export const CLOUD_APP_FEATURES: AppFeatures = {
  upgradePage: false,
  backupReminder: false,
  treesPage: true,
  useAppPage: false,
  accounts: true,
  avatarRoute: false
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

/**
 * Whether a photo may be asked from `/api/avatar`. Yes where no provider is mounted: only
 * the web has pages outside the dashboard.
 */
export function useAvatarRoute(): boolean {
  return useContext(AppConfigContext)?.avatarRoute ?? true
}

/** Where signing out leads; `/login` where no provider says otherwise. */
export function useSignedOutPage(): string {
  return useContext(AppConfigContext)?.signedOutPage ?? '/login'
}
