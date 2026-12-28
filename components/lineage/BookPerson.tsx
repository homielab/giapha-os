import { Cake, Flower2, MapPin, type LucideIcon } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'

import { formatSolarDate, type BookEntry } from '@/core/tree/lineageBook'
import type { TranslationValues } from '@/lib/i18n/interpolate'
import type { TranslationKey } from '@/lib/i18n/messages'
import { formatLunarDate } from '@/utils/dateHelpers'
import { memberHref } from '@/utils/memberLinks'

export type Translate = (
  key: TranslationKey,
  values?: TranslationValues
) => string

const PARENT_LABELS = {
  father: 'lineageBookFather',
  mother: 'lineageBookMother',
  parent: 'lineageBookParent'
} as const

const SPOUSE_LABELS = {
  wife: 'lineageBookWife',
  husband: 'lineageBookHusband',
  spouse: 'lineageBookSpouse'
} as const

/** One member in the family book. Names jump to that member's own entry. */
export default function BookPerson({
  entry,
  t
}: {
  entry: BookEntry
  t: Translate
}) {
  const p = entry.person
  const born = formatSolarDate(p.birth_year, p.birth_month, p.birth_day)
  const died = formatSolarDate(p.death_year, p.death_month, p.death_day)
  const lunar = entry.deathLunar ? formatLunarDate(entry.deathLunar, t) : null
  const death = [
    died ? t('lineageBookDied', { date: died }) : null,
    lunar ? t('lineageBookDeathLunar', { date: lunar }) : null
  ].filter(Boolean)
  const facts: { icon: LucideIcon; text: string }[] = []
  if (born)
    facts.push({ icon: Cake, text: t('lineageBookBorn', { date: born }) })
  if (death.length) facts.push({ icon: Flower2, text: death.join(' · ') })
  if (entry.burialPlace)
    facts.push({
      icon: MapPin,
      text: t('lineageBookBuried', { place: entry.burialPlace })
    })
  const hasFamily =
    entry.parents.length + entry.spouses.length + entry.children.length > 0

  return (
    <article
      id={`person-${p.id}`}
      className='book-entry flex scroll-mt-36 gap-3 border-t border-line px-4 py-5 transition-colors first:border-t-0 target:bg-primary-soft sm:gap-4 sm:px-6 lg:scroll-mt-24 print:break-inside-avoid print:px-0 print:py-3 print:target:bg-transparent'>
      <span className='w-7 shrink-0 text-right font-display text-heading leading-tight text-ink-muted tabular-nums'>
        {entry.ordinal}
      </span>
      <div className='min-w-0 flex-1'>
        <div className='flex flex-wrap items-center gap-x-3 gap-y-1'>
          <h3 className='text-base font-semibold text-ink'>
            <Link
              href={memberHref(p.id)}
              className='transition-colors hover:text-primary hover:underline'>
              {p.full_name}
            </Link>
          </h3>
          {p.is_in_law && (
            <span className='vui-tag'>{t('lineageBookInLawTag')}</span>
          )}
        </div>
        {p.other_names && (
          <p className='mt-0.5 text-sm text-ink-muted'>
            {t('lineageBookOtherNames', { names: p.other_names })}
          </p>
        )}
        {facts.length > 0 && (
          <ul className='mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink'>
            {facts.map(({ icon: Icon, text }) => (
              <li key={text} className='flex items-start gap-1.5'>
                <Icon
                  className='mt-0.5 size-4 shrink-0 text-ink-muted'
                  aria-hidden='true'
                />
                {text}
              </li>
            ))}
          </ul>
        )}
        {hasFamily && (
          <dl className='mt-3 grid grid-cols-[4.5rem_minmax(0,1fr)] gap-x-4 gap-y-1.5 text-sm'>
            <Relatives
              label={t('lineageBookParents')}
              people={entry.parents.map((x) => ({
                id: x.person.id,
                name: x.person.full_name,
                before: t(PARENT_LABELS[x.label])
              }))}
            />
            <Relatives
              label={t('lineageBookSpouses')}
              people={entry.spouses.map((x) => ({
                id: x.person.id,
                name: x.person.full_name,
                before: t(SPOUSE_LABELS[x.label]),
                after: x.inLaw ? t('lineageBookInLaw') : undefined
              }))}
            />
            <Relatives
              label={t('lineageBookChildren')}
              people={entry.children.map((x) => ({
                id: x.person.id,
                name: x.person.full_name,
                after: x.adopted ? t('lineageBookAdopted') : undefined
              }))}
            />
          </dl>
        )}
        {p.note && (
          <p className='mt-3 border-l-2 border-line-strong pl-3 text-sm whitespace-pre-line text-ink-muted'>
            {p.note}
          </p>
        )}
      </div>
    </article>
  )
}

function Relatives({
  label,
  people
}: {
  label: ReactNode
  people: { id: string; name: string; before?: string; after?: string }[]
}) {
  if (people.length === 0) return null
  return (
    <>
      <dt className='text-ink-muted'>{label}</dt>
      <dd className='text-ink'>
        {people.map((person, i) => (
          <span key={person.id}>
            {i > 0 && ', '}
            {person.before && `${person.before} `}
            <a href={`#person-${person.id}`} className='vui-link'>
              {person.name}
            </a>
            {person.after && ` ${person.after}`}
          </span>
        ))}
      </dd>
    </>
  )
}
