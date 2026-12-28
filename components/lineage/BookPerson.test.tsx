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
