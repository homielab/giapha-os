import Link from 'next/link'
import { Fragment, type ReactNode } from 'react'

import { formatSolarDate } from '@/core/tree/bookFacts'
import type {
  BookChildGroup,
  BookEntry,
  BookMember,
  BookRef,
  BookSpouse,
  BookSpouseRef
} from '@/core/tree/lineageBook'
import type { TranslationValues } from '@/lib/i18n/interpolate'
import type { TranslationKey } from '@/lib/i18n/messages'
import { formatLunarDate } from '@/utils/dateHelpers'
import { divorceLabel } from '@/utils/divorceLabel'
import { memberHref } from '@/utils/memberLinks'

export type Translate = (
  key: TranslationKey,
  values?: TranslationValues
) => string

const PARENT_SENTENCES = {
  father: 'lineageBookFather',
  mother: 'lineageBookMother',
  parent: 'lineageBookParent'
} as const

const SPOUSE_SENTENCES = {
  wife: 'lineageBookWife',
  husband: 'lineageBookHusband',
  spouse: 'lineageBookSpouse'
} as const

const IN_LAW_SENTENCES = {
  female: 'lineageBookInLawWife',
  male: 'lineageBookInLawHusband',
  other: 'lineageBookInLaw'
} as const

/** A link inside the book: the text's colour, a thin line, red when pointed at. */
export const BOOK_LINK =
  'underline decoration-line-strong decoration-1 underline-offset-4 transition-colors hover:text-primary hover:decoration-primary focus-visible:text-primary focus-visible:decoration-primary'

const TARGET =
  'scroll-mt-32 rounded-sm transition-colors target:bg-fill lg:scroll-mt-24 print:target:bg-transparent'

/** A sentence from the messages with links (or other nodes) in its `{places}`. */
function fill(template: string, nodes: Record<string, ReactNode>) {
  return template.split(/(\{\w+\})/).map((part, i) => {
    const name = /^\{(\w+)\}$/.exec(part)?.[1]
    return (
      <Fragment key={i}>
        {name !== undefined && name in nodes ? nodes[name] : part}
      </Fragment>
    )
  })
}

/**
 * One entry of the family book, written as text: a member of the family line,
 * their spouses and their children. A name in the text jumps to where that
 * person is described.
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
      className={`book-entry mt-10 first:mt-0 ${TARGET}`}>
      <h3 className='relative text-[1.375rem] leading-snug font-semibold text-ink print:text-[14pt]'>
        {/* In the margin where the sheet has one; above the name on phones and paper */}
        <span className='block text-base leading-normal font-normal whitespace-nowrap text-ink-muted tabular-nums sm:absolute sm:top-[0.3em] sm:right-full sm:mr-4 print:static! print:mr-0!'>
          {entry.number}
        </span>
        <ProfileLink member={entry} />
      </h3>
      <MemberText member={entry} t={t} />
      {entry.spouses.map((spouse) => (
        <Spouse key={spouse.person.id} spouse={spouse} t={t} />
      ))}
      {entry.childGroups.map((group) => (
        <Children
          key={`${group.kind}-${group.parent?.person.id}`}
          group={group}
          t={t}
        />
      ))}
    </article>
  )
}

function childrenLabel({ kind, parent }: BookChildGroup, t: Translate) {
  const name = parent?.person.full_name ?? ''
  if (kind === 'with') return t('lineageBookChildrenWith', { name })
  if (kind === 'of') return t('lineageBookChildrenOf', { name })
  if (kind === 'other') return t('lineageBookChildrenOther')
  return t('lineageBookChildren')
}

/** The children of one couple: a short numbered list with birth years. */
function Children({ group, t }: { group: BookChildGroup; t: Translate }) {
  return (
    <div className='mt-4'>
      <p className='text-ink-muted'>{childrenLabel(group, t)}</p>
      <ol className='list-decimal pl-7 marker:text-ink-muted'>
        {group.children.map((child) => {
          const year = child.person.birth_year
          const key =
            year == null
              ? child.adopted
                ? 'lineageBookChildAdopted'
                : null
              : child.adopted
                ? 'lineageBookChildBornAdopted'
                : 'lineageBookChildBorn'
          const name = <RefLink member={child} />
          return (
            <li key={child.person.id}>
              {key ? fill(t(key), { name, year }) : name}
            </li>
          )
        })}
      </ol>
    </div>
  )
}

/** A spouse described here, or one sentence pointing to their own entry. */
function Spouse({ spouse, t }: { spouse: BookSpouse; t: Translate }) {
  const sentence = t(SPOUSE_SENTENCES[spouse.label])
  const ended = spouse.divorce && `${divorceLabel(spouse.divorce.year, t)}.`
  if (!spouse.described)
    return (
      <p className='mt-4'>
        {fill(sentence, { name: <RefLink member={spouse} numbered /> })}
        {ended && ` ${ended}`}
      </p>
    )
  return (
    <div id={`person-${spouse.person.id}`} className={`mt-4 ${TARGET}`}>
      <MemberText
        member={spouse.described}
        lead={fill(sentence, {
          name: (
            <strong className='font-semibold'>
              <ProfileLink member={spouse} />
            </strong>
          )
        })}
        ended={ended}
        otherSpouses={spouse.described.otherSpouses}
        t={t}
      />
    </div>
  )
}

function ProfileLink({ member }: { member: Pick<BookMember, 'person'> }) {
  return (
    <Link href={memberHref(member.person.id)} className={BOOK_LINK}>
      {member.person.full_name}
    </Link>
  )
}

/** A name that jumps to where the person is described, with that entry's number. */
function RefLink({
  member,
  numbered = false
}: {
  member: BookRef
  /** Give the number also for someone described inside a spouse's entry. */
  numbered?: boolean
}) {
  return (
    <a href={`#person-${member.person.id}`} className={BOOK_LINK}>
      {member.person.full_name}
      {(member.hasEntry || numbered) && ` (${member.number})`}
    </a>
  )
}

/** "Mất ngày …, giỗ ngày … âm lịch.": whichever of the two dates is known. */
function deathSentence(member: BookMember, t: Translate): string | null {
  const p = member.person
  const date = formatSolarDate(p.death_year, p.death_month, p.death_day)
  const exact = p.death_month != null && p.death_day != null
  // The year is in the sentence already when the full solar date is known.
  const lunarText = member.deathLunar
    ? formatLunarDate(
        { ...member.deathLunar, year: exact ? null : member.deathLunar.year },
        t
      )
    : null
  // "Mùng 5 tháng 7" starts a line elsewhere; here it follows "ngày".
  const lunar = lunarText
    ? lunarText.charAt(0).toLocaleLowerCase() + lunarText.slice(1)
    : null
  // With its year the lunar date is the day of death, not a yearly day; it
  // says more than a solar year alone.
  if (lunar && !exact && member.deathLunar?.year != null)
    return t('lineageBookDiedLunar', { date: lunar })
  if (date && lunar)
    return t(exact ? 'lineageBookDiedDayLunar' : 'lineageBookDiedYearLunar', {
      date,
      lunar
    })
  if (date)
    return t(exact ? 'lineageBookDiedDay' : 'lineageBookDiedYear', { date })
  return lunar ? t('lineageBookDeathLunar', { date: lunar }) : null
}

/** What the book says about one member: a paragraph of sentences, then the note. */
function MemberText({
  member,
  lead,
  ended,
  otherSpouses = [],
  t
}: {
  member: BookMember
  /** Opens the paragraph, e.g. "Vợ là …." for a spouse. */
  lead?: ReactNode
  /** Follows the lead when that marriage ended: "Đã ly hôn năm …." */
  ended?: string | null
  otherSpouses?: BookSpouseRef[]
  t: Translate
}) {
  const p = member.person
  const born = formatSolarDate(p.birth_year, p.birth_month, p.birth_day)
  const sentences: ReactNode[] = []
  if (lead) sentences.push(lead)
  if (ended) sentences.push(ended)
  if (p.other_names)
    sentences.push(t('lineageBookOtherNames', { names: p.other_names }))
  // A spouse's paragraph already says whose wife or husband they are.
  if (p.is_in_law && !lead) sentences.push(t(IN_LAW_SENTENCES[p.gender]))
  if (born)
    sentences.push(
      t(
        p.birth_month != null && p.birth_day != null
          ? 'lineageBookBornDay'
          : 'lineageBookBornYear',
        { date: born }
      )
    )
  const death = deathSentence(member, t)
  if (death) sentences.push(death)
  if (member.burialPlace)
    sentences.push(t('lineageBookBuried', { place: member.burialPlace }))
  for (const parent of member.parents)
    sentences.push(
      fill(t(PARENT_SENTENCES[parent.label]), {
        name: <RefLink member={parent} />
      })
    )
  for (const spouse of otherSpouses)
    sentences.push(
      fill(
        t(
          !spouse.divorce
            ? 'lineageBookAlsoMarried'
            : spouse.divorce.year == null
              ? 'lineageBookOnceMarried'
              : 'lineageBookOnceMarriedYear'
        ),
        {
          name: <RefLink member={spouse} numbered />,
          year: spouse.divorce?.year
        }
      )
    )

  return (
    <>
      {sentences.length > 0 && (
        <p className='mt-2'>
          {sentences.map((sentence, i) => (
            <Fragment key={i}>
              {i > 0 && ' '}
              {sentence}
            </Fragment>
          ))}
        </p>
      )}
      {p.note && (
        <p className='mt-3 break-words whitespace-pre-line'>{p.note}</p>
      )}
    </>
  )
}
