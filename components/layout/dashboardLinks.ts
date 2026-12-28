import {
  ArrowUpCircle,
  BarChart2,
  BookOpen,
  CalendarDays,
  Database,
  GitMerge,
  Image as ImageIcon,
  Landmark,
  LayoutDashboard,
  ListOrdered,
  Network,
  ScrollText,
  Users,
  type LucideIcon
} from 'lucide-react'

import type { TranslationKey } from '@/lib/i18n/messages'

export interface DashboardLink {
  href: string
  icon: LucideIcon
  labelKey: TranslationKey
}

/** Account menu, for every member. */
export const MENU_LINKS: DashboardLink[] = [
  { href: '/dashboard', icon: LayoutDashboard, labelKey: 'dashboard' },
  { href: '/dashboard/members', icon: Network, labelKey: 'familyTree' },
  { href: '/dashboard/family', icon: ScrollText, labelKey: 'familyIntroTitle' },
  { href: '/dashboard/hall', icon: Landmark, labelKey: 'hallTitle' },
  {
    href: '/dashboard/lineage/book',
    icon: BookOpen,
    labelKey: 'lineageBookTitle'
  },
  { href: '/dashboard/kinship', icon: GitMerge, labelKey: 'kinship' },
  { href: '/dashboard/stats', icon: BarChart2, labelKey: 'statistics' }
]

export const UPGRADE_HREF = '/dashboard/upgrade'
/** The web's page about the app; `useAppPage` of `useAppConfig()` says whether it exists. */
export const USE_APP_HREF = '/dashboard/app'

/** The page to manage users; `accounts` of `useAppConfig()` says whether it is offered. */
export const USERS_HREF = '/dashboard/users'

const ADMIN_LINKS: DashboardLink[] = [
  { href: USERS_HREF, icon: Users, labelKey: 'manageUsers' },
  { href: '/dashboard/lineage', icon: ListOrdered, labelKey: 'lineageOrder' },
  { href: '/dashboard/data', icon: Database, labelKey: 'backupRestore' },
  { href: UPGRADE_HREF, icon: ArrowUpCircle, labelKey: 'upgrade' }
]

/** Account menu, for admins; pass `useAppConfig()`. */
export function adminLinks({
  upgradePage,
  accounts
}: {
  upgradePage: boolean
  accounts: boolean
}): DashboardLink[] {
  return ADMIN_LINKS.filter(
    (link) =>
      (upgradePage || link.href !== UPGRADE_HREF) &&
      (accounts || link.href !== USERS_HREF)
  )
}

/** Pages the search offers: the menu plus the ones reached from the dashboard. */
export const SEARCH_LINKS: DashboardLink[] = [
  ...MENU_LINKS,
  { href: '/dashboard/events', icon: CalendarDays, labelKey: 'eventsTitle' },
  { href: '/dashboard/gallery', icon: ImageIcon, labelKey: 'galleryTitle' }
]
