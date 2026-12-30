import { describe, expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'

import {
  buildLineageBook,
  type BookRelationshipRow,
  type LineageBookPerson
} from '@/core/tree/lineageBook'
import { translate } from '@/lib/i18n/messages'

import BookPerson from './BookPerson'

const member = (
  id: string,
  generation: number | null,
  over: Partial<LineageBookPerson> = {}
): LineageBookPerson => ({
  id,
  full_name: `Name ${id}`,
  gender: 'male',
  birth_year: null,
  birth_month: null,
  birth_day: null,
  death_year: null,
  death_month: null,
  death_day: null,
  death_lunar_year: null,
  death_lunar_month: null,
  death_lunar_day: null,
  is_deceased: false,
  is_in_law: false,
  birth_order: null,
  generation,
  other_names: null,
  note: null,
  ...over
})

const rel = (type: string, a: string, b: string): BookRelationshipRow => ({
  id: `${type}-${a}-${b}`,
  type,
  person_a: a,
  person_b: b
})

const wife = { gender: 'female', is_in_law: true } as const

const book = buildLineageBook(
  [
    member('root', 1),
    member('wife1', 1, { ...wife, note: 'A note about wife1' }),
    member('wife2', 1, wife),
    member('son', 2),
    member('daughter', 2, { gender: 'female' }),
    member('cousin', 2),
    member('lost', null)
  ],
  [
    rel('marriage', 'root', 'wife1'),
    rel('marriage', 'root', 'wife2'),
    rel('marriage', 'daughter', 'cousin'),
    rel('biological_child', 'root', 'son'),
    rel('biological_child', 'wife1', 'son'),
    rel('biological_child', 'root', 'daughter'),
    rel('biological_child', 'wife2', 'daughter'),
    rel('biological_child', 'wife2', 'lost')
  ]
)

describe('BookPerson', () => {
  const html = renderToStaticMarkup(
    <>
      {[...book.generations.flatMap((g) => g.entries), ...book.unknown].map(
        (entry) => (
          <BookPerson
            key={entry.person.id}
            entry={entry}
            t={(key, values) => translate('en', key, values)}
          />
        )
      )}
    </>
  )
  const ids = [...html.matchAll(/ id="person-([^"]+)"/g)].map((m) => m[1])
  const targets = [...html.matchAll(/href="#person-([^"]+)"/g)].map((m) => m[1])

  test('each member has one place in the book, and every link leads to one', () => {
    expect([...ids].sort()).toEqual(
      ['root', 'wife1', 'wife2', 'son', 'daughter', 'cousin', 'lost'].sort()
    )
    expect(targets).toContain('wife1')
    for (const id of targets) expect(ids).toContain(id)
  })

  test('names point to entries by number, and a spouse keeps their note', () => {
    expect(html).toContain('Name son (2.')
    expect(html).not.toContain('Name wife1 (')
    expect(html).toContain('A note about wife1')
  })
})

describe('the text of an entry', () => {
  const t = (key: Parameters<typeof translate>[1], values?: object) =>
    translate('en', key, values as never)
  const render = (over: Partial<LineageBookPerson>) =>
    renderToStaticMarkup(
      <BookPerson
        entry={
          buildLineageBook([member('one', 1, over)], []).generations[0]
            .entries[0]
        }
        t={t}
      />
    )

  test('says nothing about facts nobody entered', () => {
    expect(render({})).not.toContain('<p')
  })

  test('dates read as sentences, by what is known of them', () => {
    const html = render({
      birth_year: 1902,
      birth_month: 3,
      birth_day: 15,
      death_year: 1975,
      is_deceased: true
    })
    expect(html).toContain(t('lineageBookBornDay', { date: '15/3/1902' }))
    expect(html).toContain(t('lineageBookDiedYear', { date: '1975' }))
  })

  test('a lunar date with its year is the day of death, without one a yearly day', () => {
    const lunar = { death_lunar_month: 7, death_lunar_day: 16 }
    const dated = render({
      ...lunar,
      death_lunar_year: 1975,
      is_deceased: true
    })
    expect(dated).toContain(t('lineageBookDiedLunar', { date: '' }).slice(0, 8))
    expect(dated).toContain('1975')
    expect(dated).not.toContain(
      t('lineageBookDeathLunar', { date: '' }).slice(0, 12)
    )
    const yearly = render({ ...lunar, is_deceased: true })
    expect(yearly).toContain(
      t('lineageBookDeathLunar', { date: '' }).slice(0, 12)
    )
  })

  test('a full death date comes with its lunar anniversary', () => {
    const html = render({
      death_year: 1975,
      death_month: 8,
      death_day: 22,
      is_deceased: true
    })
    expect(html).toContain(
      t('lineageBookDiedDayLunar', { date: '22/8/1975', lunar: '16/7' })
    )
  })
})

describe('a divorce in the family book', () => {
  const t = (key: Parameters<typeof translate>[1], values?: object) =>
    translate('vi', key, values as never)
  const persons = [
    member('root', 1),
    member('wife', 1, wife),
    member('other', 1, { is_in_law: true })
  ]
  const render = (divorce: Partial<BookRelationshipRow>) => {
    const [entry] = buildLineageBook(persons, [
      { ...rel('marriage', 'root', 'wife'), ...divorce },
      { ...rel('marriage', 'other', 'wife'), ...divorce }
    ]).generations[0].entries
    const html = renderToStaticMarkup(<BookPerson entry={entry} t={t} />)
    return html.replace(/<[^>]+>/g, '')
  }

  test('is told after the spouse’s name and for their other marriages', () => {
    const dated = render({ divorced: true, divorce_year: 1995 })
    expect(dated).toContain(`${t('divorcedInYear', { year: 1995 })}.`)
    expect(dated).toContain(
      t('lineageBookOnceMarriedYear', { name: 'Name root (1.2)', year: 1995 })
    )
    const undated = render({ divorced: true })
    expect(undated).toContain(`${t('divorced')}.`)
    expect(undated).toContain(
      t('lineageBookOnceMarried', { name: 'Name root (1.2)' })
    )
  })

  test('is not mentioned while the marriage lasts', () => {
    expect(render({})).not.toContain(t('divorced'))
  })
})
