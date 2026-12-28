'use client'

import {
  ArrowUpCircle,
  BarChart2,
  BookOpen,
  Database,
  GitMerge,
  Image as ImageIcon,
  Info,
  Landmark,
  ListOrdered,
  Network,
  ScrollText,
  Smartphone,
  Users,
  type LucideIcon
} from 'lucide-react'
import Link from 'next/link'
import type { CSSProperties } from 'react'

import TodayCard from '@/components/home/TodayCard'
import {
  UPGRADE_HREF,
  USE_APP_HREF,
  USERS_HREF
} from '@/components/layout/dashboardLinks'
import { hasAppLinks } from '@/lib/appLinks'
import { useAppConfig } from '@/lib/data/AppConfigProvider'
import { useData } from '@/lib/data/ConnectorProvider'
import { eventSources } from '@/lib/data/resources'
import { useI18n } from '@/lib/i18n/useI18n'
import { vnToday } from '@/utils/dateHelpers'
import { computeEvents, filterVisibleEvents } from '@/utils/eventHelpers'
import { ceremonyEvents } from '@/utils/hall/ceremonies'
import { hallForAnniversary, hallHref } from '@/utils/hall/links'

/**
 * The dashboard's first screen: today's date, the events of the next 30 days (loaded in
 * the browser) and the way to every feature.
 */
export default function DashboardHome() {
  const { t } = useI18n()
  const { session, upgradePage, useAppPage, accounts } = useAppConfig()
  const { isAdmin } = session
  const { data, error } = useData(eventSources)
  // The route's error screen; its "try again" starts a fresh load.
  if (!data && error !== undefined) throw error

  // The yearly ceremonies of the ancestral hall are events too.
  const halls = data?.halls.halls ?? []
  const upcomingEvents = data
    ? filterVisibleEvents(
        computeEvents(
          data.persons,
          [...data.customEvents, ...ceremonyEvents(halls)],
          vnToday()
        )
      ).filter((e) => e.daysUntil >= 0 && e.daysUntil <= 30)
    : []

  // On a death anniversary, the way to the hall to offer incense.
  const offerAtHall = upcomingEvents.flatMap((evt) => {
    if (evt.type !== 'death_anniversary' || evt.daysUntil !== 0) return []
    const hall = evt.personId ? hallForAnniversary(halls, evt.personId) : null
    return hall ? [{ evt, href: hallHref(hall.id, evt.personId) }] : []
  })

  /* ── Feature lists ────────────────────────────────────────────── */
  const publicFeatures: Feature[] = [
    {
      title: t('familyTree'),
      description: t('familyTreeDescription'),
      icon: Network,
      href: '/dashboard/members'
    },
    {
      title: t('familyIntroTitle'),
      description: t('familyIntroDescriptionShort'),
      icon: ScrollText,
      href: '/dashboard/family'
    },
    {
      title: t('hallTitle'),
      description: t('hallDescriptionShort'),
      icon: Landmark,
      href: '/dashboard/hall'
    },
    {
      title: t('lineageBookTitle'),
      description: t('lineageBookDescriptionShort'),
      icon: BookOpen,
      href: '/dashboard/lineage/book'
    },
    {
      title: t('kinship'),
      description: t('kinshipDescription'),
      icon: GitMerge,
      href: '/dashboard/kinship'
    },
    {
      title: t('statsPageTitle'),
      description: t('statisticsDescription'),
      icon: BarChart2,
      href: '/dashboard/stats'
    },
    {
      title: t('galleryTitle'),
      description: t('galleryDescriptionShort'),
      icon: ImageIcon,
      href: '/dashboard/gallery'
    },
    {
      title: t('about'),
      description: t('aboutDescriptionShort'),
      icon: Info,
      href: '/about'
    },
    {
      title: t('useAppTitle'),
      description: t('useAppDescriptionShort'),
      icon: Smartphone,
      href: USE_APP_HREF
    }
    // The app's page only says "coming soon" until the app can be downloaded
  ].filter(
    (feature) => feature.href !== USE_APP_HREF || (useAppPage && hasAppLinks())
  )

  const adminFeatures = [
    {
      title: t('manageUsers'),
      description: t('manageUsersDescription'),
      icon: Users,
      href: USERS_HREF
    },
    {
      title: t('lineageOrder'),
      description: t('lineageDescription'),
      icon: ListOrdered,
      href: '/dashboard/lineage'
    },
    {
      title: t('backupRestore'),
      description: t('backupDescriptionShort'),
      icon: Database,
      href: '/dashboard/data'
    },
    {
      title: t('upgrade'),
      description: t('upgradeDescriptionShort'),
      icon: ArrowUpCircle,
      href: UPGRADE_HREF
    }
  ].filter(
    (feature: Feature) =>
      (upgradePage || feature.href !== UPGRADE_HREF) &&
      (accounts || feature.href !== USERS_HREF)
  )

  return (
    <main className='mx-auto flex w-full max-w-7xl flex-1 flex-col p-4 sm:p-8'>
      <h1 className='sr-only'>{t('dashboard')}</h1>
      <TodayCard
        events={data ? upcomingEvents : null}
        halls={halls}
        offerAtHall={offerAtHall}
      />

      {/* ── Feature Grid ──────────────────────────────────── */}
      <div className='space-y-10'>
        <section>
          <div className={FEATURE_GRID}>
            {publicFeatures.map((feat, i) => (
              <FeatureCard key={feat.href} feature={feat} order={i + 1} />
            ))}
          </div>
        </section>

        {isAdmin && (
          <section>
            <h2 className='mb-4 font-display text-heading font-semibold text-ink'>
              {t('adminSection')}
            </h2>
            <div className={FEATURE_GRID}>
              {adminFeatures.map((feat, i) => (
                <FeatureCard
                  key={feat.href}
                  feature={feat}
                  order={publicFeatures.length + i + 1}
                />
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  )
}

interface Feature {
  title: string
  description: string
  icon: LucideIcon
  href: string
}

const FEATURE_GRID = 'grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3'

// One colour (primary) for every feature: the title and the icon tell them
// apart, not a colour each.
function FeatureCard({
  feature,
  order
}: {
  feature: Feature
  /** Place in the entrance sequence. */
  order: number
}) {
  const Icon = feature.icon
  return (
    <Link
      href={feature.href}
      style={{ '--enter-order': order } as CSSProperties}
      className='enter group vui-card flex items-center gap-4 p-4 transition duration-200 hover:-translate-y-0.5 hover:border-line-strong active:translate-y-0'>
      <span className='flex size-11 shrink-0 items-center justify-center rounded-md bg-primary-soft text-primary transition-transform duration-200 group-hover:scale-110'>
        <Icon className='size-5' aria-hidden='true' />
      </span>
      <span className='min-w-0'>
        <span className='block text-sm font-semibold text-ink transition-colors group-hover:text-primary'>
          {feature.title}
        </span>
        <span className='mt-0.5 line-clamp-2 block text-sm text-ink-muted'>
          {feature.description}
        </span>
      </span>
    </Link>
  )
}
