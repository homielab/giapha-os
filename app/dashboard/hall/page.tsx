import { Navigation, Pencil } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'

import HallExperience, {
  type HallTablet
} from '@/components/hall/HallExperience'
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
import { EmptyState } from '@/components/ui/empty-state'
import { getConnector, getGateway } from '@/connectors/cloud/serverConnector'
import { getIsAdmin, getUser } from '@/connectors/cloud/serverSession'
import { getServerTranslations } from '@/lib/i18n/server'
import { signGalleryRows } from '@/services/gallery'
import {
  loadHallPerson,
  loadHallPersons,
  loadHallPhotoRows,
  loadHalls,
  loadMyPrayers,
  loadOfferings
} from '@/services/hall'
import { formatIsoDay, vnToday } from '@/utils/dateHelpers'
import {
  burnProgress,
  ceremonyViews,
  directionsUrl,
  groupOfferings,
  MAX_TABLETS,
  offeringDay,
  renderTime,
  sceneOccasion,
  worshippedViews,
  type CeremonyView,
  type HallPerson
} from '@/utils/hall'
import { isUuid } from '@/utils/uuid'

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerTranslations()
  return { title: t('hallTitle') }
}

/** The hall's photos with signed addresses; none when signing fails. */
async function loadHallPhotos(hallId: string) {
  const connector = await getConnector()
  try {
    const rows = await loadHallPhotoRows(connector.gateway, hallId)
    const items = await signGalleryRows(connector.files, rows)
    return items.filter((item) => item.image_url)
  } catch (err) {
    console.error('Cannot load hall photos:', err)
    return []
  }
}

const MAIN = 'mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6 lg:px-8'

export default async function HallPage({
  searchParams
}: {
  searchParams: Promise<{ gio?: string | string[] }>
}) {
  const [{ t, locale }, gateway, isAdmin, user, params] = await Promise.all([
    getServerTranslations(),
    getGateway(),
    getIsAdmin(),
    getUser(),
    searchParams
  ])
  const { halls, status } = await loadHalls(gateway)
  const hall = halls[0]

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
                  href='/dashboard/hall/edit'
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
  const serverNow = renderTime()
  const gio =
    typeof params.gio === 'string' && isUuid(params.gio) ? params.gio : null
  const [persons, offerings, photos, prayers] = await Promise.all([
    loadHallPersons(gateway, hall),
    loadOfferings(gateway, hall.id),
    loadHallPhotos(hall.id),
    loadMyPrayers(gateway)
  ])
  // The member whose death anniversary brought the visitor here.
  let visited: HallPerson | null = gio ? (persons.get(gio) ?? null) : null
  if (gio && !visited) visited = await loadHallPerson(gateway, gio)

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
    offerings.find((o) => o.userId === user?.id)?.offeredBy ?? ''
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
              <Navigation className='size-4' aria-hidden='true' />
              {t('hallDirections')}
            </a>
          )}
          {isAdmin && (
            <Link
              href='/dashboard/hall/edit'
              className='vui-btn'
              data-variant='secondary'>
              <Pencil className='size-4' aria-hidden='true' />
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
          hallId={hall.id}
          hallName={hall.name}
          incenseEnabled={hall.incenseEnabled}
          board={hall.inscriptions.find((i) => i.kind === 'board')}
          couplet={hall.inscriptions.find((i) => i.kind === 'couplet')}
          tablets={tablets}
          tet={occasion.tet}
          feast={notices.length > 0}
          offerings={recent}
          todayNames={todayNames}
          currentUserId={user?.id ?? null}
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
            : [])
        ]}
      />
    </main>
  )
}
