import Link from 'next/link'
import type { ReactNode } from 'react'

import { Seal } from '@/components/ui/seal'
import type { TranslationKey, TranslationValues } from '@/lib/i18n/messages'
import type { OfferingDay } from '@/utils/hall/incense'
import { MAX_TABLETS } from '@/utils/hall/scene'
import type { Hall, HallCeremony, HallInscription } from '@/utils/hall/types'

type Translate = (key: TranslationKey, values?: TranslationValues) => string

/** A name that links to the member's profile when there is one. */
export function PersonName({ id, name }: { id: string | null; name: string }) {
  if (!id) return <>{name}</>
  return (
    <Link
      href={`/dashboard/members/${id}`}
      className='font-medium text-primary underline underline-offset-2'>
      {name}
    </Link>
  )
}

function Heading({ children }: { children: ReactNode }) {
  return (
    <h2 className='mb-3 font-display text-xl font-semibold text-ink'>
      {children}
    </h2>
  )
}

function Empty({ children }: { children: ReactNode }) {
  return <p className='text-sm text-ink-muted'>{children}</p>
}

export interface NextCeremony {
  name: string
  /** "Thứ Ba, 19/1/2027" */
  dateLabel: string
  lunarLabel: string
  daysUntil: number
}

function daysLabel(daysUntil: number, t: Translate) {
  if (daysUntil === 0) return t('today')
  if (daysUntil === 1) return t('tomorrow')
  return t('hallDaysLeft', { count: daysUntil })
}

interface AboutProps {
  hall: Hall
  /** Names of the head and keeper, linked when they are members. */
  head: { id: string | null; name: string } | null
  keeper: { id: string | null; name: string } | null
  next: NextCeremony | null
  t: Translate
}

/** Introduction, milestones, the next ceremony and the facts of the hall. */
export function HallAbout({ hall, head, keeper, next, t }: AboutProps) {
  const facts: [string, ReactNode][] = [
    [t('hallFieldKind'), t(`hallKind_${hall.kind}`)],
    [t('hallFieldAddress'), hall.address],
    [t('hallFieldBuiltYear'), hall.builtYear],
    [t('hallFieldFacing'), hall.facing],
    [t('hallFieldArchitecture'), hall.architecture],
    [t('hallHead'), head && <PersonName {...head} />],
    [
      t('hallKeeper'),
      (keeper || hall.keeperContact) && (
        <>
          {keeper && <PersonName {...keeper} />}
          {keeper && hall.keeperContact && ' · '}
          {hall.keeperContact}
        </>
      )
    ]
  ]
  return (
    <div className='grid items-start gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]'>
      <div className='space-y-4'>
        <section className='vui-card p-5'>
          <Heading>{t('hallAboutHeading')}</Heading>
          {hall.introduction ? (
            <p className='text-base leading-relaxed break-words whitespace-pre-line text-ink'>
              {hall.introduction}
            </p>
          ) : (
            <Empty>{t('hallNoIntroduction')}</Empty>
          )}
        </section>
        {hall.milestones.length > 0 && (
          <section className='vui-card p-5'>
            <Heading>{t('hallMilestonesHeading')}</Heading>
            <ol
              className='vui-timeline'
              aria-label={t('hallMilestonesHeading')}>
              {hall.milestones.map((milestone, i) => (
                <li key={i} className='vui-timeline-item' data-status='done'>
                  <span className='vui-timeline-marker' aria-hidden='true' />
                  <div className='vui-timeline-content'>
                    {milestone.year && (
                      <time className='vui-timeline-time'>
                        {milestone.year}
                      </time>
                    )}
                    <p className='vui-timeline-title'>{milestone.title}</p>
                    {milestone.text && (
                      <p className='vui-timeline-text whitespace-pre-line'>
                        {milestone.text}
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          </section>
        )}
      </div>
      <div className='space-y-4'>
        {next && (
          <section className='vui-card p-5'>
            <Heading>{t('hallNextCeremony')}</Heading>
            <p className='text-base font-semibold text-ink'>{next.name}</p>
            <p className='text-sm text-ink-muted'>
              {next.dateLabel} · {next.lunarLabel}
            </p>
            <p className='mt-2'>
              <span className='vui-tag' data-tone='highlight'>
                {daysLabel(next.daysUntil, t)}
              </span>
            </p>
          </section>
        )}
        <section className='vui-card p-5'>
          <Heading>{t('hallInfoHeading')}</Heading>
          <dl className='grid gap-2.5 text-sm'>
            {facts.map(
              ([label, value]) =>
                value && (
                  <div
                    key={label}
                    className='grid grid-cols-[6.5rem_1fr] gap-2'>
                    <dt className='text-ink-muted'>{label}</dt>
                    <dd className='font-medium break-words text-ink'>
                      {value}
                    </dd>
                  </div>
                )
            )}
          </dl>
        </section>
      </div>
    </div>
  )
}

export interface WorshippedRow {
  name: string
  title: string
  details: string
  anniversary: string | null
  personId: string | null
  generation: number | null
}

/** Everyone worshipped in the hall, in the order of the altar. */
export function HallWorshippedList({
  rows,
  t
}: {
  rows: WorshippedRow[]
  t: Translate
}) {
  if (rows.length === 0) return <Empty>{t('hallWorshippedEmpty')}</Empty>
  return (
    <>
      <p className='mb-3 text-sm text-ink-muted'>{t('hallWorshippedIntro')}</p>
      <ul className='vui-list' aria-label={t('hallTabWorshipped')}>
        {rows.map((row, i) => {
          const body = (
            <>
              <span className='vui-list-start'>
                <Seal size='sm' decorative>
                  {row.generation ?? '–'}
                </Seal>
              </span>
              <span className='vui-list-body'>
                <span className='vui-list-title'>{row.name}</span>
                <span className='vui-list-subtitle'>
                  {[
                    row.title,
                    row.details,
                    row.personId ? '' : t('hallNoProfile')
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
              </span>
              {row.anniversary && (
                <span className='vui-list-end'>
                  <span className='vui-tag' data-tone='highlight'>
                    {row.anniversary}
                  </span>
                </span>
              )}
            </>
          )
          return row.personId ? (
            <li key={i}>
              <Link
                href={`/dashboard/members/${row.personId}`}
                className='vui-list-item'>
                {body}
              </Link>
            </li>
          ) : (
            <li key={i} className='vui-list-item'>
              {body}
            </li>
          )
        })}
      </ul>
      {rows.length > MAX_TABLETS && (
        <p className='mt-3 text-sm text-ink-muted'>
          {t('hallWorshippedMore', { count: MAX_TABLETS })}
        </p>
      )}
    </>
  )
}

/** Every board and couplet, with its reading and meaning. */
export function HallInscriptionList({
  inscriptions,
  t
}: {
  inscriptions: HallInscription[]
  t: Translate
}) {
  if (inscriptions.length === 0)
    return <Empty>{t('hallInscriptionsEmpty')}</Empty>
  return (
    <ul className='grid gap-4 sm:grid-cols-2'>
      {inscriptions.map((item, i) => (
        <li key={i} className='vui-card p-5'>
          <h2 className='mb-2 flex flex-wrap items-center gap-2 text-base font-semibold text-ink'>
            {t(item.kind === 'couplet' ? 'hallCouplet' : 'hallBoard')}
            {item.place && <span className='vui-tag'>{item.place}</span>}
          </h2>
          {item.han.some(Boolean) && (
            <p className='hall-han mb-1 text-2xl text-primary' lang='zh-Hant'>
              {item.han.map((line, k) => (
                <span key={k} className='block'>
                  {line}
                </span>
              ))}
            </p>
          )}
          <p className='font-display text-lg font-semibold text-ink'>
            {item.reading.map((line, k) => (
              <span key={k} className='block'>
                {line}
              </span>
            ))}
          </p>
          {item.meaning && (
            <p className='mt-1 text-sm whitespace-pre-line text-ink-muted'>
              {item.meaning}
            </p>
          )}
        </li>
      ))}
    </ul>
  )
}

export interface CeremonyRow {
  ceremony: HallCeremony
  /** Null when the day never comes (a lunar 30th that no year has). */
  next: NextCeremony | null
  /** Day and month number of the next occurrence, for the date block. */
  day: number | null
  monthLabel: string
}

/** The yearly ceremonies, soonest first. */
export function HallCeremonyList({
  rows,
  t
}: {
  rows: CeremonyRow[]
  t: Translate
}) {
  if (rows.length === 0) return <Empty>{t('hallCeremoniesEmpty')}</Empty>
  return (
    <>
      <p className='mb-3 text-sm text-ink-muted'>{t('hallCeremoniesIntro')}</p>
      <ul className='vui-card divide-y divide-line'>
        {rows.map(({ ceremony, next, day, monthLabel }) => {
          const soon = next !== null && next.daysUntil <= 30
          return (
            <li key={ceremony.id} className='flex items-start gap-4 p-4'>
              <div
                aria-hidden='true'
                className={`w-16 shrink-0 rounded-md px-1 py-1.5 text-center ${soon ? 'bg-highlight-soft text-highlight' : 'bg-fill text-ink'}`}>
                <span className='block font-display text-2xl leading-tight font-semibold'>
                  {day ?? '–'}
                </span>
                <span className='block text-xs font-medium'>{monthLabel}</span>
              </div>
              <div className='min-w-0 flex-1'>
                <h2 className='flex flex-wrap items-center gap-2 text-base font-semibold text-ink'>
                  {ceremony.name}
                  {next && (
                    <span
                      className='vui-tag'
                      data-tone={soon ? 'highlight' : undefined}>
                      {daysLabel(next.daysUntil, t)}
                    </span>
                  )}
                </h2>
                <p className='text-sm text-ink-muted'>
                  {t(
                    ceremony.calendar === 'lunar'
                      ? 'hallEveryYearLunar'
                      : 'hallEveryYearSolar',
                    { day: ceremony.day, month: ceremony.month }
                  )}
                  {next && ` · ${next.dateLabel}`}
                </p>
                {ceremony.note && (
                  <p className='mt-1.5 text-sm whitespace-pre-line text-ink'>
                    {ceremony.note}
                  </p>
                )}
              </div>
            </li>
          )
        })}
      </ul>
    </>
  )
}

export interface OfferingBookDay extends OfferingDay {
  dateLabel: string
  /** The reader's own prayers of that day. */
  prayers: string[]
}

/** Who offered incense, day by day, with the reader's own prayers. */
export function HallOfferingBook({
  days,
  t
}: {
  days: OfferingBookDay[]
  t: Translate
}) {
  if (days.length === 0) return <Empty>{t('hallOfferingsEmpty')}</Empty>
  return (
    <>
      <p className='mb-3 text-sm text-ink-muted'>{t('hallOfferingsIntro')}</p>
      <ul className='vui-card divide-y divide-line'>
        {days.map((day) => (
          <li key={day.day} className='p-4'>
            <h2 className='flex flex-wrap items-center gap-2 text-sm font-semibold text-ink'>
              {day.dateLabel}
              {day.occasions.map((occasion) => (
                <span key={occasion} className='vui-tag' data-tone='highlight'>
                  {occasion}
                </span>
              ))}
            </h2>
            <p className='mt-1 text-sm break-words text-ink'>
              {day.names.join(', ')}
            </p>
            {day.prayers.map((prayer, i) => (
              <p
                key={i}
                className='mt-2 rounded-md bg-fill px-3 py-2 text-sm whitespace-pre-line text-ink'>
                <span className='block text-xs font-medium text-ink-muted'>
                  {t('hallMyPrayer')}
                </span>
                {prayer}
              </p>
            ))}
          </li>
        ))}
      </ul>
    </>
  )
}
