import { EmptyState } from '@homielab/vui-react/empty-state'
import { Link as VuiLink } from '@homielab/vui-react/link'
import { Seal } from '@homielab/vui-react/seal'
import { buttonProps } from '@homielab/vui-react/vui'
import Link from 'next/link'

import PrintButton from '@/components/layout/PrintButton'
import { buildBookIndex } from '@/core/tree/bookIndex'
import {
  countMembers,
  type BookEntry,
  type LineageBook
} from '@/core/tree/lineageBook'
import { cssString } from '@/utils/cssString'
import { generationName } from '@/utils/generationName'

import BookContents from './BookContents'
import BookIndex from './BookIndex'
import BookPerson, { BOOK_LINK, type Translate } from './BookPerson'

interface Section {
  id: string
  label: string
  /** null: the members whose generation is unknown. */
  generation: number | null
  entries: BookEntry[]
}

// The book is the one place set in the serif at a book's size (DESIGN.md).
const SHEET =
  'mx-auto w-full max-w-[42rem] rounded-sm border border-line bg-raised px-5 py-8 font-display text-[1.0625rem] leading-[1.6] text-ink shadow-sm sm:px-16 sm:py-16 sm:text-[1.125rem] print:max-w-none print:text-[11.5pt] print:border-0 print:bg-transparent print:p-0 print:shadow-none'

const PART_TITLE =
  'text-center text-[1.625rem] leading-tight font-semibold text-balance text-ink print:text-[18pt]'

/**
 * "Phả ký" on screen and on paper: one sheet with the title page, the family's
 * introduction as the preface, the contents and a chapter per generation. On
 * screen the contents also stay beside the sheet. Printed (`app/globals.css`,
 * "The family book on paper"), the title page is page 1 alone, every part
 * starts a new page and the pages carry the title and their number.
 */
export default function LineageBookView({
  book,
  introduction,
  year,
  printedOn,
  isAdmin,
  t
}: {
  book: LineageBook
  /** The text about the family: the preface. */
  introduction: string
  /** The year on the title page. */
  year: number
  printedOn: string
  isAdmin: boolean
  t: Translate
}) {
  const title = book.surname
    ? t('lineageBookTitleSurname', { surname: book.surname })
    : t('lineageBookTitle')
  const sections: Section[] = book.generations.map((g) => ({
    id: `gen-${g.generation}`,
    label: generationName(g.generation, t),
    generation: g.generation,
    entries: g.entries
  }))
  if (book.unknown.length > 0)
    sections.push({
      id: 'gen-unknown',
      label: t('lineageBookUnknownGeneration'),
      generation: null,
      entries: book.unknown
    })
  const total = sections.reduce((sum, s) => sum + countMembers(s.entries), 0)
  const people = (count: number) => t('lineageBookMembers', { count })
  const index = buildBookIndex(book)

  return (
    // No overflow here: a scroll container would stop the contents from sticking.
    <main className='lineage-book mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6 sm:py-8 print:max-w-none print:p-0'>
      {/* The running head of the printed pages; a margin box cannot read the page. */}
      <style>{`@page book{@top-center{content:"${cssString(title)}"}}`}</style>
      {total > 0 && (
        <div className='mb-4 flex justify-end print:hidden'>
          <PrintButton title={title} label={t('lineageBookPrint')} />
        </div>
      )}
      <div
        className={
          total > 0
            ? 'lg:grid lg:grid-cols-[12rem_minmax(0,1fr)] lg:gap-8 print:block'
            : undefined
        }>
        {total > 0 && (
          <BookContents
            items={[
              ...sections.map((s) => ({
                id: s.id,
                label: s.label,
                count: `${countMembers(s.entries)}`
              })),
              { id: 'book-index', label: t('lineageBookIndex'), count: '' }
            ]}
          />
        )}
        <div className='pt-4 lg:pt-0 print:pt-0'>
          <div className={SHEET}>
            <header className='book-cover enter flex min-h-[26rem] flex-col items-center justify-center gap-6 border-[3px] border-double border-line-strong px-4 py-12 text-center sm:min-h-[34rem] print:h-[96vh] print:break-after-page'>
              <Seal size='lg' decorative>
                {['Phả', 'Ký']}
              </Seal>
              <h1 className='text-[2rem] leading-tight font-semibold text-balance text-ink sm:text-[2.75rem] print:text-[30pt]'>
                {title}
              </h1>
              <Ornament />
              <div>
                {total > 0 && (
                  <p>
                    {t('lineageBookGenerationCount', {
                      count: book.generations.length
                    })}
                    {' · '}
                    {people(total)}
                  </p>
                )}
                <p className='text-ink-muted'>
                  {t('lineageBookCompiled', { year })}
                </p>
                <p className='hidden text-ink-muted print:block'>{printedOn}</p>
              </div>
            </header>

            {introduction && (
              <section
                aria-labelledby='book-preface-title'
                className='mt-16 print:mt-0'>
                <h2 id='book-preface-title' className={PART_TITLE}>
                  {t('lineageBookPreface')}
                </h2>
                <p className='mt-6 break-words whitespace-pre-line'>
                  {introduction}
                </p>
              </section>
            )}

            {total > 0 && (
              <section
                aria-labelledby='book-toc-title'
                className='mt-16 print:mt-0 print:break-before-page'>
                <h2 id='book-toc-title' className={PART_TITLE}>
                  {t('lineageBookToc')}
                </h2>
                <ol className='mt-6 space-y-1'>
                  {sections.map((s) => (
                    <li key={s.id} className='flex items-baseline gap-2'>
                      <a href={`#${s.id}`} className={BOOK_LINK}>
                        {s.label}
                      </a>
                      <span
                        aria-hidden='true'
                        className='min-w-4 flex-1 border-b border-dotted border-line-strong'
                      />
                      <span className='text-ink-muted'>
                        {people(countMembers(s.entries))}
                      </span>
                    </li>
                  ))}
                  <li>
                    <a href='#book-index' className={BOOK_LINK}>
                      {t('lineageBookIndex')}
                    </a>
                  </li>
                </ol>
              </section>
            )}

            {sections.map((s) => (
              <section
                key={s.id}
                id={s.id}
                aria-labelledby={`${s.id}-title`}
                className='mt-20 scroll-mt-32 lg:scroll-mt-24 print:mt-0 print:break-before-page print:pt-2'>
                <div className='mb-10 flex flex-col items-center gap-3 text-center'>
                  {s.generation !== null && (
                    <Seal size='sm' decorative>
                      {s.generation}
                    </Seal>
                  )}
                  <h2 id={`${s.id}-title`} className={PART_TITLE}>
                    {s.label}
                  </h2>
                  <p className='text-base text-ink-muted'>
                    {people(countMembers(s.entries))}
                  </p>
                  <Ornament />
                </div>
                {s.entries.map((entry) => (
                  <BookPerson key={entry.person.id} entry={entry} t={t} />
                ))}
              </section>
            ))}

            {total > 0 && (
              <section
                id='book-index'
                aria-labelledby='book-index-title'
                className='mt-20 scroll-mt-32 lg:scroll-mt-24 print:mt-0 print:break-before-page print:pt-2'>
                <h2 id='book-index-title' className={PART_TITLE}>
                  {t('lineageBookIndex')}
                </h2>
                <p className='mt-3 text-center text-base text-ink-muted'>
                  {t('lineageBookIndexNote')}
                </p>
                <BookIndex items={index} />
              </section>
            )}
          </div>

          {total === 0 ? (
            <div className='mt-6'>
              <EmptyState
                headingLevel={2}
                title={t('lineageBookEmpty')}
                actions={
                  <Link
                    href='/dashboard/members'
                    {...buttonProps({ variant: 'secondary' })}>
                    {t('familyTree')}
                  </Link>
                }
              />
            </div>
          ) : (
            <p className='mx-auto mt-8 max-w-[42rem] text-small text-ink-muted print:hidden'>
              {t('footerDisclaimer')}
            </p>
          )}

          {isAdmin && (
            <p className='mx-auto mt-4 max-w-[42rem] text-sm print:hidden'>
              <VuiLink
                render={<Link href='/dashboard/lineage' />}
                className='font-medium'>
                {t('lineagePageTitle')}
              </VuiLink>
            </p>
          )}
        </div>
      </div>
    </main>
  )
}

/** A thin rule with a gold lozenge: under the title and each chapter opening. */
function Ornament() {
  return (
    <div aria-hidden='true' className='flex items-center justify-center gap-3'>
      <span className='h-px w-12 bg-line-strong' />
      <span className='size-1.5 rotate-45 bg-gold' />
      <span className='h-px w-12 bg-line-strong' />
    </div>
  )
}
