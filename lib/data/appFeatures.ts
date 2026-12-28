import type { AppConfig } from './AppConfigProvider'

// Not in AppConfigProvider.tsx: a server component that imports a constant from a
// 'use client' file gets a reference to it, and spreading that gives an empty object.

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
