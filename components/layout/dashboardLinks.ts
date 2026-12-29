import type { IconProps } from '@homielab/vui-react/icon'
import {
  BookOpenIcon,
  CalendarDaysIcon,
  ChartNoAxesColumnIcon,
  CircleArrowUpIcon,
  DatabaseIcon,
  GitMergeIcon,
  ImageIcon,
  LandmarkIcon,
  LayoutDashboardIcon,
  ListOrderedIcon,
  NetworkIcon,
  ScrollTextIcon,
  UsersIcon
} from '@homielab/vui-react/icons'
import type { ComponentType } from 'react'

import type { TranslationKey } from '@/lib/i18n/messages'

export interface DashboardLink {
  href: string
  icon: ComponentType<IconProps>
  labelKey: TranslationKey
}

/** Account menu, for every member. */
export const MENU_LINKS: DashboardLink[] = [
  { href: '/dashboard', icon: LayoutDashboardIcon, labelKey: 'dashboard' },
  { href: '/dashboard/members', icon: NetworkIcon, labelKey: 'familyTree' },
  {
    href: '/dashboard/family',
    icon: ScrollTextIcon,
    labelKey: 'familyIntroTitle'
  },
  { href: '/dashboard/hall', icon: LandmarkIcon, labelKey: 'hallTitle' },
  {
    href: '/dashboard/lineage/book',
    icon: BookOpenIcon,
    labelKey: 'lineageBookTitle'
  },
  { href: '/dashboard/kinship', icon: GitMergeIcon, labelKey: 'kinship' },
  {
    href: '/dashboard/stats',
    icon: ChartNoAxesColumnIcon,
    labelKey: 'statistics'
  }
]

export const UPGRADE_HREF = '/dashboard/upgrade'
/** The web's page about the app; `useAppPage` of `useAppConfig()` says whether it exists. */
export const USE_APP_HREF = '/dashboard/app'

/** The page to manage users; `accounts` of `useAppConfig()` says whether it is offered. */
export const USERS_HREF = '/dashboard/users'

const ADMIN_LINKS: DashboardLink[] = [
  { href: USERS_HREF, icon: UsersIcon, labelKey: 'manageUsers' },
  {
    href: '/dashboard/lineage',
    icon: ListOrderedIcon,
    labelKey: 'lineageOrder'
  },
  { href: '/dashboard/data', icon: DatabaseIcon, labelKey: 'backupRestore' },
  { href: UPGRADE_HREF, icon: CircleArrowUpIcon, labelKey: 'upgrade' }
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
  {
    href: '/dashboard/events',
    icon: CalendarDaysIcon,
    labelKey: 'eventsTitle'
  },
  { href: '/dashboard/gallery', icon: ImageIcon, labelKey: 'galleryTitle' }
]
