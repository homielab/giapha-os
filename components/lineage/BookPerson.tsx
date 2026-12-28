import { Cake, Flower2, MapPin, type LucideIcon } from 'lucide-react'
import Link from 'next/link'

import { formatSolarDate } from '@/core/tree/bookFacts'
import type {
  BookChildGroup,
  BookEntry,
  BookMember,
  BookRef,
  BookSpouse
} from '@/core/tree/lineageBook'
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

const TARGET =
  'scroll-mt-36 transition-colors target:bg-primary-soft lg:scroll-mt-24 print:target:bg-transparent'

/**
 * One entry of the family book: a member of the family line, their spouses and
 * their children. A name in the text jumps to where that person is described.
 */
export default function BookPerson({
  entry,
  t
}: {
  entry: BookEntry
  t: Translate
}) {
  return (
    <article
      id={`person-${entry.person.id}`}
      className={`book-entry flex gap-3 border-t border-line px-4 py-5 first:border-t-0 sm:gap-4 sm:px-6 print:break-inside-avoid print:px-0 print:py-3 ${TARGET}`}>
      <span className='min-w-9 shrink-0 text-right font-display text-base leading-6 text-ink-muted tabular-nums'>
        {entry.number}
      </span>
      <div className='min-w-0 flex-1 space-y-4'>
        <div>
          <div className='flex flex-wrap items-center gap-x-3 gap-y-1'>
            <h3 className='text-base font-semibold text-ink'>
              <ProfileLink member={entry} />
            </h3>
            {entry.person.is_in_law && (
              <span className='vui-tag'>{t('lineageBookInLawTag')}</span>
            )}
          </div>
          <MemberText member={entry} t={t} />
        </div>
        {entry.spouses.map((spouse) => (
          <Spouse key={spouse.person.id} spouse={spouse} t={t} />
        ))}
        {entry.childGroups.length > 0 && (
          <dl className={ROWS}>
            {entry.childGroups.map((group) => (
              <Relatives
                key={`${group.kind}-${group.parent?.person.id}`}
                label={childrenLabel(group, t)}
                wide={group.kind !== 'all'}
                people={group.children.map((child) => ({
                  ref: child,
                  after: child.adopted ? t('lineageBookAdopted') : undefined
                }))}
              />
            ))}
          </dl>
        )}
      </div>
    </article>
  )
}

const ROWS = 'grid grid-cols-[4.5rem_minmax(0,1fr)] gap-x-4 gap-y-1.5 text-sm'

function childrenLabel({ kind, parent }: BookChildGroup, t: Translate) {
  const name = parent?.person.full_name ?? ''
  if (kind === 'with') return t('lineageBookChildrenWith', { name })
  if (kind === 'of') return t('lineageBookChildrenOf', { name })
  if (kind === 'other') return t('lineageBookChildrenOther')
  return t('lineageBookChildren')
}

/** A spouse described here, or one line pointing to their own entry. */
function Spouse({ spouse, t }: { spouse: BookSpouse; t: Translate }) {
  const label = t(SPOUSE_LABELS[spouse.label])
  if (!spouse.described)
    return (
      <dl className={ROWS}>
        <Relatives label={label} people={[{ ref: spouse }]} numbered />
      </dl>
    )
  return (
    <div id={`person-${spouse.person.id}`} className={TARGET}>
      <p className='text-sm text-ink-muted'>{label}</p>
      <h4 className='text-base font-semibold text-ink'>
        <ProfileLink member={spouse} />
      </h4>
      <MemberText
        member={spouse.described}
        otherSpouses={spouse.described.otherSpouses}
        t={t}
      />
    </div>
  )
}

function ProfileLink({ member }: { member: Pick<BookMember, 'person'> }) {
  return (
    <Link
      href={memberHref(member.person.id)}
      className='transition-colors hover:text-primary hover:underline'>
      {member.person.full_name}
    </Link>
  )
}

/** What the book says about one member, below their name. */
function MemberText({
  member,
  otherSpouses = [],
  t
}: {
  member: BookMember
  otherSpouses?: BookRef[]
  t: Translate
}) {
  const p = member.person
  const born = formatSolarDate(p.birth_year, p.birth_month, p.birth_day)
  const died = formatSolarDate(p.death_year, p.death_month, p.death_day)
  const lunar = member.deathLunar ? formatLunarDate(member.deathLunar, t) : null
  const death = [
    died ? t('lineageBookDied', { date: died }) : null,
    lunar ? t('lineageBookDeathLunar', { date: lunar }) : null
  ].filter(Boolean)
  const facts: { icon: LucideIcon; text: string }[] = []
  if (born)
    facts.push({ icon: Cake, text: t('lineageBookBorn', { date: born }) })
  if (death.length) facts.push({ icon: Flower2, text: death.join(' · ') })
  if (member.burialPlace)
    facts.push({
      icon: MapPin,
      text: t('lineageBookBuried', { place: member.burialPlace })
    })

  return (
    <>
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
      {member.parents.length + otherSpouses.length > 0 && (
        <dl className={`mt-2 ${ROWS}`}>
          <Relatives
            label={t('lineageBookParents')}
            people={member.parents.map((parent) => ({
              ref: parent,
              before: t(PARENT_LABELS[parent.label])
            }))}
          />
          <Relatives
            label={t('lineageBookOtherSpouses')}
            people={otherSpouses.map((ref) => ({ ref }))}
            numbered
          />
        </dl>
      )}
      {p.note && (
        <p className='mt-3 border-l-2 border-line-strong pl-3 text-sm whitespace-pre-line text-ink-muted'>
          {p.note}
        </p>
      )}
    </>
  )
}

function Relatives({
  label,
  people,
  wide = false,
  numbered = false
}: {
  label: string
  people: { ref: BookRef; before?: string; after?: string }[]
  /** The label has a line of its own. */
  wide?: boolean
  /** Give the number also for someone described inside a spouse's entry. */
  numbered?: boolean
}) {
  if (people.length === 0) return null
  const span = wide ? 'col-span-2' : ''
  return (
    <>
      <dt className={`text-ink-muted ${span}`}>{label}</dt>
      <dd className={`text-ink ${span}`}>
        {people.map(({ ref, before, after }, i) => (
          <span key={ref.person.id}>
            {i > 0 && ', '}
            {before && `${before} `}
            <a href={`#person-${ref.person.id}`} className='vui-link'>
              {ref.person.full_name}
              {(ref.hasEntry || numbered) && ` (${ref.number})`}
            </a>
            {after && ` ${after}`}
          </span>
        ))}
      </dd>
    </>
  )
}
