import {
  CalendarDaysIcon,
  HouseIcon,
  NetworkIcon
} from '@homielab/vui-react/icons'

import type { DashboardLink } from '@/components/layout/dashboardLinks'

export const BAR_ITEM_CLASS =
  'relative flex min-h-14 min-w-0 flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-center text-xs leading-tight font-medium text-ink-muted before:absolute before:inset-x-3 before:top-0 before:h-0.5 before:rounded-full focus-visible:ring-2 focus-visible:ring-focus focus-visible:outline-none focus-visible:ring-inset aria-[current=page]:font-semibold aria-[current=page]:text-primary aria-[current=page]:before:bg-primary forced-colors:aria-[current=page]:before:border-t-2 aria-expanded:text-ink'

export const BAR_LINKS: DashboardLink[] = [
  { href: '/dashboard', icon: HouseIcon, labelKey: 'navHome' },
  { href: '/dashboard/members', icon: NetworkIcon, labelKey: 'navTree' },
  { href: '/dashboard/events', icon: CalendarDaysIcon, labelKey: 'navEvents' }
]

/** Which bottom-bar link matches the current route, or null on other pages. */
export function currentBarHref(pathname: string | null): string | null {
  if (!pathname) return null
  const normalized = pathname.replace(/\/+$/, '')
  if (normalized === '/dashboard') return '/dashboard'
  for (const { href } of BAR_LINKS) {
    if (href === '/dashboard') continue
    if (normalized === href || normalized.startsWith(`${href}/`)) return href
  }
  return null
}
