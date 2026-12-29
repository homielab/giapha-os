'use client'

import { EmptyState } from '@homielab/vui-react/empty-state'
import { NavigationIcon, PencilIcon } from '@homielab/vui-react/icons'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useMemo } from 'react'

import HallExperience, {
  type HallTablet
} from '@/components/hall/HallExperience'
import HallMerit from '@/components/hall/HallMerit'
import HallPhotos from '@/components/hall/HallPhotos'
import {
  HallAbout,
  HallCeremonyList,
  HallInscriptionList,
  HallOfferingBook,
  HallWorshippedList,
  PersonName,
  type NextCeremony
} from '@/components/hall/HallSections'
import HallTabs from '@/components/hall/HallTabs'
import LoadingComponent from '@/components/layout/LoadingComponent'
import { isUuid } from '@/core/uuid'
import { useAppConfig } from '@/lib/data/AppConfigProvider'
import { useData } from '@/lib/data/ConnectorProvider'
import { hallPage } from '@/lib/data/resources'
import { useI18n } from '@/lib/i18n/useI18n'
import { formatIsoDay, vnToday } from '@/utils/dateHelpers'
import {
  burnProgress,
  ceremonyViews,
  directionsUrl,
  groupOfferings,
  hallEditHref,
  hallHref,
  hasMeritAccount,
  MAX_TABLETS,
  offeringDay,
  sceneOccasion,
  worshippedViews,
  type CeremonyView
} from '@/utils/hall'

const MAIN = 'mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6 lg:px-8'

/**
 * An ancestral hall, loaded in the browser: the one `?id=<hall id>` names, else the first.
 * `?gio=<member id>` names the member whose death anniversary brought the visitor here.
 */
export default function HallView() {
  const { t, locale } = useI18n()
  const { session } = useAppConfig()
  const { isAdmin } = session
  const params = useSearchParams()
  const uuid = (name: string) => {
    const value = params.get(name)
    return value && isUuid(value) ? value : null
  }
  const gio = uuid('gio')
  const hallId = uuid('id')
  const resource = useMemo(() => hallPage(gio, hallId), [gio, hallId])
  const { data } = useData(resource)

  // The loader never fails: what it could not read is empty, and `status` says so.
  if (!data) return <LoadingComponent />
  const {
    hall,
    halls,
    status,
    persons,
    offerings,
    photos,
    prayers,
    merit,
    meritUnreadable,
    visited
  } = data

  if (!hall)
    return (
      <main className={MAIN}>
        <h1 className='font-display text-title font-semibold text-ink'>
          {t('hallTitle')}
        </h1>
        {status === 'error' ? (
          <p role='alert' className='vui-alert mt-4 text-sm' data-tone='danger'>
            {t('hallLoadFailed')}
          </p>
        ) : status === 'missing' ? (
          <p className='vui-alert mt-4 text-sm' data-tone='accent'>
            {isAdmin ? t('hallUpgrade') : t('hallEmptyText')}
          </p>
        ) : (
          <EmptyState
            headingLevel={2}
            title={t('hallEmptyTitle')}
            description={t('hallEmptyText')}
            actions={
              isAdmin ? (
                <Link
                  href={hallEditHref()}
                  className='vui-btn'
                  data-variant='primary'>
                  {t('hallCreate')}
                </Link>
              ) : undefined
            }
          />
        )}
      </main>
    )

  const today = vnToday()
  const serverNow = data.loadedAt
  const worshippedPersons = hall.worshipped.flatMap((w) => {
    const person = w.personId ? persons.get(w.personId) : undefined
    return person ? [person] : []
  })
  const occasion = sceneOccasion(
    hall,
    visited && !worshippedPersons.includes(visited)
      ? [...worshippedPersons, visited]
      : worshippedPersons,
    today
  )
  const todayIds = new Set(occasion.anniversaries.map((a) => a.personId))

  const worshipped = worshippedViews(hall.worshipped, persons, today, t)
  const tablets: HallTablet[] = worshipped.slice(0, MAX_TABLETS).map((row) => ({
    ...row,
    today: !!row.personId && todayIds.has(row.personId)
  }))

  const dateFormat = new Intl.DateTimeFormat(
    locale === 'vi' ? 'vi-VN' : 'en-GB',
    {
      weekday: 'long',
      day: 'numeric',
      month: 'numeric',
      year: 'numeric'
    }
  )
  const monthFormat = new Intl.DateTimeFormat(
    locale === 'vi' ? 'vi-VN' : 'en-GB',
    { month: 'short', year: 'numeric' }
  )
  const toNext = (view: CeremonyView): NextCeremony | null =>
    view.next && view.daysUntil !== null
      ? {
          name: view.ceremony.name,
          dateLabel: dateFormat.format(view.next),
          lunarLabel: t(
            view.ceremony.calendar === 'lunar'
              ? 'hallEveryYearLunar'
              : 'hallEveryYearSolar',
            { day: view.ceremony.day, month: view.ceremony.month }
          ),
          daysUntil: view.daysUntil
        }
      : null
  const ceremonies = ceremonyViews(hall, today)
  const ceremonyRows = ceremonies.map((view) => ({
    ceremony: view.ceremony,
    next: toNext(view),
    day: view.next?.getDate() ?? null,
    monthLabel: view.next ? monthFormat.format(view.next) : ''
  }))

  const todayIso = formatIsoDay(today)
  const todays = offerings.filter((o) => offeringDay(o.litAt) === todayIso)
  const todayNames = [...new Set([...todays].reverse().map((o) => o.offeredBy))]
  const recent = offerings.filter(
    (o) => todays.includes(o) || burnProgress(o.litAt, serverNow) < 1
  )
  const defaultName =
    offerings.find((o) => o.userId === session.userId)?.offeredBy ?? ''
  const prayersByDay = new Map<string, string[]>()
  for (const offering of offerings) {
    const prayer = prayers.get(offering.id)
    if (!prayer) continue
    const day = offeringDay(offering.litAt)
    prayersByDay.set(day, [...(prayersByDay.get(day) ?? []), prayer])
  }
  const dayFormat = new Intl.DateTimeFormat(
    locale === 'vi' ? 'vi-VN' : 'en-GB',
    {
      weekday: 'long',
      day: 'numeric',
      month: 'numeric',
      year: 'numeric',
      timeZone: 'UTC'
    }
  )
  const bookDays = groupOfferings(offerings).map((day) => ({
    ...day,
    dateLabel: dayFormat.format(new Date(`${day.day}T00:00:00Z`)),
    prayers: prayersByDay.get(day.day) ?? []
  }))

  const linked = (id: string | null, name: string) => {
    const person = id ? persons.get(id) : undefined
    const shown = person?.full_name ?? name
    return shown ? { id: person?.id ?? null, name: shown } : null
  }
  const head = linked(hall.headPersonId, hall.headName)
  const keeper = linked(hall.keeperPersonId, hall.keeperName)
  const directions = directionsUrl(hall)
  const linkable = new Set(persons.keys())
  const subtitle = [
    hall.formalName,
    t(`hallKind_${hall.kind}`),
    hall.builtYear ? t('hallBuiltIn', { year: hall.builtYear }) : ''
  ]
    .filter(Boolean)
    .join(' · ')
  const notices = [
    ...occasion.anniversaries.map((a) =>
      t('hallTodayAnniversary', { name: a.name })
    ),
    ...occasion.ceremonies.map((name) => t('hallTodayCeremony', { name }))
  ]

  return (
    <main className={MAIN}>
      {halls.length > 1 && (
        <nav aria-label={t('hallPickerLabel')} className='mb-4'>
          <ul className='flex flex-wrap gap-2'>
            {halls.map((other) => (
              <li key={other.id}>
                <Link
                  href={hallHref(other.id, gio)}
                  aria-current={other.id === hall.id ? 'page' : undefined}
                  className='vui-btn'
                  data-size='sm'
                  data-variant={other.id === hall.id ? 'primary' : 'secondary'}>
                  {other.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
      <div className='flex flex-wrap items-start gap-x-4 gap-y-3'>
        <div className='min-w-0 flex-1 basis-72'>
          {hall.hanName && (
            <p className='hall-han text-xl text-primary' lang='zh-Hant'>
              {hall.hanName}
            </p>
          )}
          <h1 className='font-display text-title font-semibold text-ink'>
            {hall.name}
          </h1>
          <p className='mt-1 text-sm text-ink-muted'>{subtitle}</p>
          {(hall.address || head) && (
            <p className='mt-1 text-sm text-ink-muted'>
              {hall.address}
              {hall.address && head && ' · '}
              {head && (
                <>
                  {t('hallHead')}: <PersonName {...head} />
                </>
              )}
            </p>
          )}
        </div>
        <div className='flex flex-wrap gap-2'>
          {directions && (
            <a
              href={directions}
              target='_blank'
              rel='noreferrer'
              className='vui-btn'
              data-variant='secondary'>
              <NavigationIcon className='size-4' aria-hidden='true' />
              {t('hallDirections')}
            </a>
          )}
          {isAdmin && (
            <Link
              href={hallEditHref(hall.id)}
              className='vui-btn'
              data-variant='secondary'>
              <PencilIcon className='size-4' aria-hidden='true' />
              {t('hallEdit')}
            </Link>
          )}
        </div>
      </div>

      {notices.length > 0 && (
        <ul className='mt-4 space-y-2'>
          {notices.map((notice) => (
            <li
              key={notice}
              className='rounded-md bg-highlight-soft px-3 py-2 text-sm font-medium text-highlight'>
              {notice}
            </li>
          ))}
        </ul>
      )}

      <div className='mt-4'>
        <HallExperience
          key={hall.id}
          hallId={hall.id}
          hallName={hall.name}
          incenseEnabled={hall.incenseEnabled && !session.isGuest}
          board={hall.inscriptions.find((i) => i.kind === 'board')}
          couplet={hall.inscriptions.find((i) => i.kind === 'couplet')}
          tablets={tablets}
          tet={occasion.tet}
          feast={notices.length > 0}
          offerings={recent}
          todayNames={todayNames}
          currentUserId={session.userId}
          defaultName={defaultName}
          forPersonId={visited?.id ?? null}
          serverNow={serverNow}
        />
      </div>

      <HallTabs
        label={t('hallTabsLabel')}
        tabs={[
          {
            id: 'about',
            label: t('hallTabAbout'),
            content: (
              <HallAbout
                hall={hall}
                head={head}
                keeper={keeper}
                next={ceremonies.map(toNext).find(Boolean) ?? null}
                t={t}
              />
            )
          },
          {
            id: 'worshipped',
            label: t('hallTabWorshipped'),
            content: <HallWorshippedList rows={worshipped} t={t} />
          },
          {
            id: 'inscriptions',
            label: t('hallTabInscriptions'),
            content: (
              <HallInscriptionList inscriptions={hall.inscriptions} t={t} />
            )
          },
          {
            id: 'ceremonies',
            label: t('hallTabCeremonies'),
            content: <HallCeremonyList rows={ceremonyRows} t={t} />
          },
          {
            id: 'photos',
            label: t('hallTabPhotos'),
            content: <HallPhotos items={photos} />
          },
          ...(hall.incenseEnabled
            ? [
                {
                  id: 'offerings',
                  label: t('hallTabOfferings'),
                  content: <HallOfferingBook days={bookDays} t={t} />
                }
              ]
            : []),
          // Members get the tab once there is something to read in it.
          ...(hall.meritEnabled &&
          (isAdmin || merit.length > 0 || hasMeritAccount(hall.meritAccount))
            ? [
                {
                  id: 'merit',
                  label: t('hallTabMerit'),
                  content: (
                    <HallMerit
                      hallId={hall.id}
                      account={hall.meritAccount}
                      entries={merit}
                      unreadable={meritUnreadable}
                      linkable={linkable}
                      isAdmin={isAdmin}
                    />
                  )
                }
              ]
            : [])
        ]}
      />
    </main>
  )
}
