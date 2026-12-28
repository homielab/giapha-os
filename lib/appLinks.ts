/**
 * Where people get the app (desktop and mobile). The only place these addresses are written:
 * the landing page, the about page and the dashboard's "Use the app" page read them from here.
 * An empty address shows no link, so nothing points to a page that does not exist yet.
 */
export const APP_LINKS = {
  /** The app's page in the Microsoft Store: the first choice on Windows. */
  microsoftStore: '',
  /** The GitHub release that carries the installers for Windows and Mac. */
  githubRelease: 'https://github.com/homielab/giapha-os/releases/latest'
}

export type AppLinks = typeof APP_LINKS
export type AppPlatform = 'windows' | 'mac' | 'ios' | 'android'
export type AppStore = keyof AppLinks

export interface AppDownload {
  platform: AppPlatform
  /** In the order to offer them; none = not released on this platform yet. */
  links: { store: AppStore; href: string }[]
}

const STORES: Record<AppPlatform, AppStore[]> = {
  windows: ['microsoftStore', 'githubRelease'],
  mac: ['githubRelease'],
  ios: [],
  android: []
}

/** Every platform of the app with the links that exist today. */
export function appDownloads(links: AppLinks = APP_LINKS): AppDownload[] {
  return (Object.keys(STORES) as AppPlatform[]).map((platform) => ({
    platform,
    links: STORES[platform]
      .map((store) => ({ store, href: links[store].trim() }))
      .filter((link) => link.href !== '')
  }))
}

/** Whether the app can be had anywhere yet: until then the web does not send people to it. */
export function hasAppLinks(links: AppLinks = APP_LINKS): boolean {
  return appDownloads(links).some((download) => download.links.length > 0)
}

/**
 * The address the app asks for when it connects to this family tree, from the address of
 * the page being read: the site alone, without the page, its query, or a user name and
 * password written into the address.
 */
export function siteAddress(href: string): string {
  return new URL(href).origin
}
