'use client'

import { Card } from '@homielab/vui-react/card'
import {
  ArrowRightIcon,
  CakeIcon,
  FlowerIcon,
  LandmarkIcon,
  StarIcon
} from '@homielab/vui-react/icons'
import { Spinner } from '@homielab/vui-react/spinner'
import Link from 'next/link'

import { useI18n } from '@/lib/i18n/useI18n'
import { getTodayLunar, vnToday } from '@/utils/dateHelpers'
import { eventTitle } from '@/utils/eventCardLabels'
import {
  eventHref,
  formatLunarDateLabel,
  type FamilyEvent
} from '@/utils/eventHelpers'
import { hallHref, hallOfCeremonyEvent } from '@/utils/hall/links'
import type { Hall } from '@/utils/hall/types'

/* ── Event type helpers ───────────────────────────────────────────── */
const eventTypeConfig = {
  birthday: {
    icon: CakeIcon,
    color: 'text-accent',
    bg: 'bg-accent-soft'
  },
  death_anniversary: {
    icon: FlowerIcon,
    color: 'text-highlight',
    bg: 'bg-highlight-soft'
  },
  custom_event: {
    icon: StarIcon,
    color: 'text-success',
    bg: 'bg-success-soft'
  }
}

/** Today's date beside a calendar leaf, and the events of the next 30 days. */
export default function TodayCard({
  events,
  halls,
  offerAtHall
}: {
  /** Null while they load. */
  events: FamilyEvent[] | null
  halls: Hall[]
  /** Today's death anniversaries that have a hall to offer incense at. */
  offerAtHall: { evt: FamilyEvent; href: string }[]
}) {
  const { t } = useI18n()
  const lunar = getTodayLunar(t)

  return (
    <Card
      role='none'
      className='enter group relative mb-8 transition-colors duration-300 *:gap-4 *:p-4 focus-within:border-line-strong hover:border-line-strong sm:*:p-5 md:*:flex-row md:*:items-center md:*:gap-6'>
      <div className='flex items-center gap-4 border-line md:w-[38%] md:shrink-0 md:border-r md:pr-6'>
        <CalendarLeaf />
        <div className='min-w-0 text-sm font-medium'>
          <p className='text-base font-semibold text-ink'>{lunar.solarStr}</p>
          <p className='mt-1 text-ink'>
            <span className='text-ink-muted'>{t('dashboardTodayLunar')}</span>{' '}
            {lunar.lunarDayStr}
          </p>
          <p className='text-ink-muted'>
            {t('lunarYear', { year: lunar.lunarYear })}
          </p>
        </div>
      </div>

      <div className='min-w-0 flex-1'>
        {!events ? (
          <p
            role='status'
            className='flex items-center gap-2 text-sm text-ink-muted'>
            <Spinner size='sm' aria-hidden='true' />
            {t('loadingFamilyTree')}
          </p>
        ) : events.length > 0 ? (
          <div className='space-y-4'>
            <Link
              href='/dashboard/events'
              className='flex items-center justify-between after:absolute after:inset-0 after:rounded-lg focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-focus'>
              <span className='flex items-center gap-2.5 text-sm font-medium text-ink-muted'>
                <span className='relative flex size-2'>
                  <span className='absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75'></span>
                  <span className='relative inline-flex size-2 rounded-full bg-primary'></span>
                </span>
                {t('upcomingEvents', { count: events.length })}
              </span>
              <ArrowRightIcon
                aria-hidden='true'
                className='size-5 text-line-strong transition duration-300 group-hover:text-ink-muted'
              />
            </Link>
            <div className='grid grid-cols-1 gap-3 sm:grid-cols-2'>
              {events.slice(0, 4).map((evt) => {
                const cfg = eventTypeConfig[evt.type]
                const Icon = cfg.icon
                // A ceremony opens the hall that holds it.
                const ceremonyHall = hallOfCeremonyEvent(halls, evt.personId)
                return (
                  <Link
                    key={`${evt.type}-${evt.personId}-${evt.nextOccurrence.getTime()}`}
                    href={
                      ceremonyHall ? hallHref(ceremonyHall.id) : eventHref(evt)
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
                      <LandmarkIcon className='size-4' aria-hidden='true' />
                      {eventTitle(evt, t)} · {t('hallOfferFromEvent')}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            {events.length > 4 && (
              <p className='mt-2 text-center text-sm font-medium text-ink-muted sm:text-left'>
                {t('moreEvents', {
                  count: events.length - 4
                })}
              </p>
            )}
          </div>
        ) : (
          <p className='flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-medium'>
            <span className='text-ink-muted'>{t('noUpcomingEvents')}</span>
            <Link
              href='/dashboard/events'
              className='inline-flex items-center gap-1.5 text-primary after:absolute after:inset-0 after:rounded-lg focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-focus'>
              {t('viewYearEvents')}
              <ArrowRightIcon className='size-4' aria-hidden='true' />
            </Link>
          </p>
        )}
      </div>
    </Card>
  )
}

/**
 * Today as a small sheet of the wall calendar: only the binding and the day of vui's
 * `vui-lich-bloc`, whose full sheet needs 15rem. Decoration: the date is in words beside it.
 */
function CalendarLeaf() {
  const { locale } = useI18n()
  const today = vnToday()
  const month = new Intl.DateTimeFormat(locale, {
    month: locale === 'vi' ? 'long' : 'short'
  }).format(today)
  return (
    <div className='vui-lich-bloc w-20 shrink-0' aria-hidden='true'>
      <div className='vui-lich-bloc-sheet rounded-md'>
        <div className='vui-lich-bloc-head justify-center tracking-normal whitespace-nowrap normal-case'>
          <span className='inline-block first-letter:uppercase'>{month}</span>
        </div>
        <div className='vui-lich-bloc-day'>{today.getDate()}</div>
      </div>
    </div>
  )
}
