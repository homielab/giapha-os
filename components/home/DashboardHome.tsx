'use client'

import {
  ArrowUpCircle,
  BarChart2,
  BookOpen,
  Database,
  GitMerge,
  Image as ImageIcon,
  Landmark,
  ListOrdered,
  ScrollText,
  Smartphone,
  Users
} from 'lucide-react'

import {
  FeatureCard,
  TreeCard,
  type Feature
} from '@/components/home/FeatureCards'
import { cardSpan, FEATURE_GRID } from '@/components/home/featureGrid'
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
  const familyFeatures: Feature[] = [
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
        <section className={FEATURE_GRID}>
          <TreeCard
            title={t('familyTree')}
            description={t('familyTreeDescription')}
          />
          {familyFeatures.map((feat, i) => (
            <FeatureCard
              key={feat.href}
              feature={feat}
              span={cardSpan(i, familyFeatures.length)}
              order={i + 2}
            />
          ))}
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
                  span={cardSpan(i, adminFeatures.length)}
                  order={familyFeatures.length + i + 2}
                />
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  )
}
