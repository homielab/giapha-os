'use client'

import {
  ArrowRight,
  ArrowUpCircle,
  BarChart2,
  BookOpen,
  Cake,
  CalendarDays,
  Database,
  Flower2,
  GitMerge,
  Image as ImageIcon,
  Info,
  Landmark,
  ListOrdered,
  Network,
  ScrollText,
  Smartphone,
  Star,
  Users,
  type LucideIcon
} from 'lucide-react'
import Link from 'next/link'
import type { CSSProperties } from 'react'

import {
  UPGRADE_HREF,
  USE_APP_HREF,
  USERS_HREF
} from '@/components/layout/dashboardLinks'
import LoadingComponent from '@/components/layout/LoadingComponent'
import { useAppConfig } from '@/lib/data/AppConfigProvider'
import { useData } from '@/lib/data/ConnectorProvider'
import { eventSources } from '@/lib/data/resources'
import { useI18n } from '@/lib/i18n/useI18n'
import { getTodayLunar, vnToday } from '@/utils/dateHelpers'
import { eventTitle } from '@/utils/eventCardLabels'
import {
  computeEvents,
  eventHref,
  filterVisibleEvents,
  formatLunarDateLabel
} from '@/utils/eventHelpers'
import { ceremonyEvents } from '@/utils/hall/ceremonies'
import {
  hallForAnniversary,
  hallHref,
  hallOfCeremonyEvent
} from '@/utils/hall/links'

/* ── Event type helpers ───────────────────────────────────────────── */
const eventTypeConfig = {
  birthday: {
    icon: Cake,
    color: 'text-accent',
    bg: 'bg-accent-soft'
  },
  death_anniversary: {
    icon: Flower2,
    color: 'text-highlight',
    bg: 'bg-highlight-soft'
  },
  custom_event: {
    icon: Star,
    color: 'text-success',
    bg: 'bg-success-soft'
  }
}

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

  const lunar = getTodayLunar(t)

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
  ].filter((feature) => useAppPage || feature.href !== USE_APP_HREF)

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
      {/* ── Today's Date & Upcoming Events ─────────────────── */}
      <section className='enter group vui-card relative mb-10 block overflow-hidden transition-colors duration-300 focus-within:border-line-strong hover:border-line-strong'>
        <div className='relative flex flex-col items-center gap-6 p-6 sm:gap-8 sm:p-8 md:flex-row'>
          {/* Date section */}
          <div className='flex w-full flex-col items-center gap-4 border-line text-center md:w-[35%] md:items-start md:border-r md:pr-8 md:text-left'>
            <div className='flex size-16 shrink-0 items-center justify-center rounded-lg bg-fill text-ink-muted'>
              <CalendarDays className='size-7' aria-hidden='true' />
            </div>
            <div className='mt-1'>
              <p className='text-sm font-medium text-ink'>{lunar.solarStr}</p>
              <div className='mt-3 inline-flex items-center gap-2 rounded-md bg-fill px-3 py-1.5'>
                <span className='text-sm font-medium text-ink-muted'>
                  {t('dashboardTodayLunar')}
                </span>
                <span className='text-sm font-medium text-ink'>
                  {lunar.lunarDayStr}
                </span>
              </div>
              <p className='mt-2 flex items-center justify-center gap-1 pl-1 text-sm font-medium text-ink-muted md:justify-start'>
                {t('lunarYear', { year: lunar.lunarYear })}
              </p>
            </div>
          </div>

          {/* Events summary */}
          <div className='w-full flex-1 md:w-[65%]'>
            {!data ? (
              <LoadingComponent />
            ) : upcomingEvents.length > 0 ? (
              <div className='space-y-4'>
                <Link
                  href='/dashboard/events'
                  className='flex items-center justify-between after:absolute after:inset-0 after:rounded-lg focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-focus'>
                  <span className='flex items-center gap-2.5 text-sm font-medium text-ink-muted'>
                    <span className='relative flex size-2'>
                      <span className='absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75'></span>
                      <span className='relative inline-flex size-2 rounded-full bg-primary'></span>
                    </span>
                    {t('upcomingEvents', { count: upcomingEvents.length })}
                  </span>
                  <ArrowRight
                    aria-hidden='true'
                    className='size-5 text-line-strong transition duration-300 group-hover:text-ink-muted'
                  />
                </Link>
                <div className='grid grid-cols-1 gap-3 sm:grid-cols-2'>
                  {upcomingEvents.slice(0, 4).map((evt) => {
                    const cfg = eventTypeConfig[evt.type]
                    const Icon = cfg.icon
                    // A ceremony opens the hall that holds it.
                    const ceremonyHall = hallOfCeremonyEvent(
                      halls,
                      evt.personId
                    )
                    return (
                      <Link
                        key={`${evt.type}-${evt.personId}-${evt.nextOccurrence.getTime()}`}
                        href={
                          ceremonyHall
                            ? hallHref(ceremonyHall.id)
                            : eventHref(evt)
                        }
                        className='relative z-10 flex items-center gap-3.5 rounded-md bg-fill p-3 transition-colors duration-200 hover:bg-fill focus-visible:ring-2 focus-visible:ring-focus focus-visible:outline-none'>
                        <div
                          className={`size-10 rounded-md ${cfg.bg} flex shrink-0 items-center justify-center`}>
                          <Icon
                            className={`size-4 ${cfg.color}`}
                            aria-hidden='true'
                          />
                        </div>
                        <div className='min-w-0 flex-1'>
                          <span className='block truncate text-sm font-medium text-ink'>
                            {eventTitle(evt, t)}
                          </span>
                          <span className='block pt-0.5 text-sm font-medium text-ink-muted'>
                            {evt.daysUntil === 0
                              ? t('today')
                              : evt.daysUntil === 1
                                ? t('tomorrow')
                                : t('daysFromNow', {
                                    count: evt.daysUntil
                                  })}{' '}
                            · {formatLunarDateLabel(evt, t)}
                          </span>
                        </div>
                      </Link>
                    )
                  })}
                </div>
                {offerAtHall.length > 0 && (
                  <ul className='relative z-10 space-y-1'>
                    {offerAtHall.map(({ evt, href }) => (
                      <li key={evt.personId}>
                        <Link
                          href={href}
                          className='inline-flex items-center gap-1.5 text-sm font-medium text-primary underline-offset-2 hover:underline'>
                          <Landmark className='size-4' aria-hidden='true' />
                          {eventTitle(evt, t)} · {t('hallOfferFromEvent')}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
                {upcomingEvents.length > 4 && (
                  <p className='mt-2 text-center text-sm font-medium text-ink-muted sm:text-left'>
                    {t('moreEvents', {
                      count: upcomingEvents.length - 4
                    })}
                  </p>
                )}
              </div>
            ) : (
              <div className='flex h-full flex-col items-center justify-center gap-3 py-6'>
                <div className='rounded-lg bg-fill p-4 text-ink-muted'>
                  <CalendarDays className='size-6' aria-hidden='true' />
                </div>
                <Link
                  href='/dashboard/events'
                  className='px-4 text-center text-sm font-medium text-ink after:absolute after:inset-0 after:rounded-lg focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-focus'>
                  {t('noUpcomingEvents')}
                </Link>
                <div className='mt-1 flex items-center gap-2 text-sm font-medium text-primary'>
                  <span>{t('viewYearEvents')}</span>
                  <ArrowRight className='size-4' aria-hidden='true' />
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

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
            <h3 className='mb-4 font-display text-heading font-semibold text-ink'>
              {t('adminSection')}
            </h3>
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
