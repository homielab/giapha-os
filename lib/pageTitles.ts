import type { TranslationKey } from '@/lib/i18n/messages'

/**
 * The browser title of each page both builds have, and of the app's own pages, by route. The web renders it on the
 * server (`pageMetadata`), the app sets it in the browser (`lib/app/AppTitle.tsx`); a page
 * missing here fails `lib/pageTitles.test.ts`.
 */
export const PAGE_TITLES = {
  '/about': 'aboutTitle',
  '/dashboard': 'dashboard',
  '/dashboard/data': 'backupTitle',
  '/dashboard/events': 'eventsTitle',
  '/dashboard/family': 'familyIntroTitle',
  '/dashboard/gallery': 'galleryTitle',
  '/dashboard/hall': 'hallTitle',
  '/dashboard/hall/edit': 'hallEditTitle',
  '/dashboard/kinship': 'kinshipPageTitle',
  '/dashboard/lineage': 'lineagePageTitle',
  '/dashboard/lineage/book': 'lineageBookTitle',
  '/dashboard/members': 'familyTree',
  '/dashboard/members/detail': 'familyTree',
  '/dashboard/members/edit': 'editMember',
  '/dashboard/members/new': 'newMember',
  '/dashboard/stats': 'statsPageTitle',
  '/dashboard/users': 'manageUsers',
  // The app only.
  '/connect': 'connectTitle',
  '/trees': 'myTreesTitle'
} as const satisfies Record<string, TranslationKey>

export type TitledPage = keyof typeof PAGE_TITLES

/** The title of the page at this address; a static file server may add `/` or `.html`. */
export function pageTitleKey(pathname: string): TranslationKey | undefined {
  const route = pathname.replace(/(\/index)?\.html$/, '').replace(/\/+$/, '')
  return Object.hasOwn(PAGE_TITLES, route)
    ? PAGE_TITLES[route as TitledPage]
    : undefined
}
