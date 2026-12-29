import { describe, expect, test } from 'bun:test'

import { solarToLunar } from '@/core/lunar/lunarCalendar'
import { Person, Relationship } from '@/core/types'

import { burialPlaceOf, deathLunarDate, mostCommonSurname } from './bookFacts'
import { buildBookIndex } from './bookIndex'
import {
  buildLineageBook,
  countMembers,
  type BookEntry,
  type BookRelationshipRow,
  type LineageBook,
  type LineageBookPerson
} from './lineageBook'
import { computeGenerations, computeInLaws } from './lineageCompute'
import { buildAdjacencyLists } from './treeHelpers'

const person = (over: Partial<LineageBookPerson>): LineageBookPerson => ({
  id: 'p',
  full_name: 'Nguyễn Văn An',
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
  generation: null,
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

const entriesOf = (book: LineageBook): BookEntry[] => [
  ...book.generations.flatMap((g) => g.entries),
  ...book.unknown
]

/** Ids in the order they are described, repeats included. */
const describedIn = (book: LineageBook): string[] =>
  entriesOf(book).flatMap((e) => [
    e.person.id,
    ...e.spouses.filter((s) => s.described).map((s) => s.person.id)
  ])

const entryOf = (book: LineageBook, id: string): BookEntry => {
  const entry = entriesOf(book).find((e) => e.person.id === id)
  if (!entry) throw new Error(`no entry for ${id}`)
  return entry
}

/** The groups as [kind, parent id, child ids]. */
const groupsOf = (entry: BookEntry) =>
  entry.childGroups.map((g) => [
    g.kind,
    g.parent?.person.id ?? null,
    g.children.map((c) => c.person.id)
  ])

describe('mostCommonSurname', () => {
  test('the most common first token, only with two or more bearers', () => {
    expect(
      mostCommonSurname([
        person({ full_name: 'Nguyễn A' }),
        person({ full_name: 'Nguyễn B' }),
        person({ full_name: 'Trần C' })
      ])
    ).toBe('Nguyễn')
    expect(mostCommonSurname([person({ full_name: 'Nguyễn A' })])).toBeNull()
  })

  test('in-laws are not counted', () => {
    expect(
      mostCommonSurname([
        person({ full_name: 'Nguyễn A' }),
        person({ full_name: 'Nguyễn B' }),
        person({ full_name: 'Trần C', is_in_law: true }),
        person({ full_name: 'Trần D', is_in_law: true }),
        person({ full_name: 'Trần E', is_in_law: true })
      ])
    ).toBe('Nguyễn')
  })

  test('NFC and NFD spellings count as one surname', () => {
    expect(
      mostCommonSurname([
        person({ full_name: 'Nguyễn A'.normalize('NFC') }),
        person({ full_name: 'Nguyễn B'.normalize('NFD') }),
        person({ full_name: 'Trần C' })
      ])
    ).toBe('Nguyễn')
  })

  test('a tie goes to the earliest generation', () => {
    expect(
      mostCommonSurname([
        person({ full_name: 'Trần A', generation: 2 }),
        person({ full_name: 'Trần B', generation: 3 }),
        person({ full_name: 'Nguyễn C', generation: 1 }),
        person({ full_name: 'Nguyễn D', generation: 2 })
      ])
    ).toBe('Nguyễn')
  })

  test('a tie with no generation goes to the first surname by name', () => {
    expect(
      mostCommonSurname([
        person({ full_name: 'Trần C' }),
        person({ full_name: 'Trần D' }),
        person({ full_name: 'Nguyễn A' }),
        person({ full_name: 'Nguyễn B' })
      ])
    ).toBe('Nguyễn')
  })

  test('a tie within the earliest generation goes to the first surname by name', () => {
    expect(
      mostCommonSurname([
        person({ full_name: 'Trần A', generation: 1 }),
        person({ full_name: 'Trần B', generation: 2 }),
        person({ full_name: 'Lê C', generation: 1 }),
        person({ full_name: 'Lê D', generation: 2 }),
        person({ full_name: 'Đỗ E', generation: 3 }),
        person({ full_name: 'Đỗ F', generation: 3 })
      ])
    ).toBe('Lê')
  })
})

describe('buildLineageBook', () => {
  const grandfather = person({
    id: 'ong',
    full_name: 'Nguyễn Văn Cả',
    generation: 1,
    birth_year: 1920
  })
  const grandmother = person({
    id: 'ba',
    full_name: 'Trần Thị Bà',
    gender: 'female',
    generation: 1,
    birth_year: 1923
  })
  const father = person({
    id: 'cha',
    full_name: 'Nguyễn Văn Hai',
    generation: 2,
    birth_order: 1,
    birth_year: 1945
  })
  const uncle = person({
    id: 'chau',
    full_name: 'Nguyễn Văn Ba',
    generation: 2,
    birth_order: 2,
    birth_year: 1950
  })
  const mother = person({
    id: 'me',
    full_name: 'Lê Thị Mẹ',
    gender: 'female',
    is_in_law: true,
    generation: 2,
    birth_year: 1948
  })
  const child1 = person({
    id: 'con1',
    full_name: 'Nguyễn Thị Con Gái',
    gender: 'female',
    generation: 3,
    birth_order: 2,
    birth_year: 1972
  })
  const child2 = person({
    id: 'con2',
    full_name: 'Nguyễn Văn Con Trai',
    generation: 3,
    birth_order: 1,
    birth_year: 1970
  })
  const child3 = person({
    id: 'con3',
    full_name: 'Đặng Văn Nuôi',
    gender: 'male',
    is_in_law: true,
    generation: 3,
    birth_year: 1971
  })
  const stranger = person({
    id: 'lac',
    full_name: 'Vô Danh',
    birth_year: 1980
  })

  const persons = [
    child1,
    child2,
    child3,
    stranger,
    father,
    uncle,
    mother,
    grandmother,
    grandfather
  ]
  const relationships = [
    rel('marriage', 'ong', 'ba'),
    rel('marriage', 'cha', 'me'),
    rel('biological_child', 'ong', 'cha'),
    rel('biological_child', 'ba', 'cha'),
    rel('biological_child', 'ong', 'chau'),
    rel('biological_child', 'ba', 'chau'),
    rel('biological_child', 'cha', 'con1'),
    rel('biological_child', 'cha', 'con2'),
    rel('adopted_child', 'cha', 'con3')
  ]

  const book = buildLineageBook(persons, relationships)

  test('generations are sorted and members follow their parents', () => {
    expect(book.generations.map((g) => g.generation)).toEqual([1, 2, 3])
    const [gen1, gen2, gen3] = book.generations.map((g) =>
      g.entries.map((e) => e.person.id)
    )
    expect(gen1).toEqual(['ong', 'ba'])
    expect(gen2).toEqual(['cha', 'chau'])
    expect(gen3).toEqual(['con2', 'con1', 'con3'])
  })

  test('siblings born in the same year follow month and day', () => {
    const b = buildLineageBook(
      [
        person({ id: 'p', generation: 1 }),
        person({
          id: 'an',
          full_name: 'An',
          generation: 2,
          birth_year: 2000,
          birth_month: 6
        }),
        person({
          id: 'binh',
          full_name: 'Bình',
          generation: 2,
          birth_year: 2000,
          birth_month: 1
        })
      ],
      [rel('biological_child', 'p', 'an'), rel('biological_child', 'p', 'binh')]
    )
    expect(b.generations[1].entries.map((e) => e.person.id)).toEqual([
      'binh',
      'an'
    ])
  })

  test('entries are numbered by generation and position', () => {
    expect(entriesOf(book).map((e) => e.number)).toEqual([
      '1.1',
      '1.2',
      '2.1',
      '2.2',
      '3.1',
      '3.2',
      '3.3',
      '?.1'
    ])
  })

  test('an entry has parents, the spouse and the children in birth order', () => {
    const cha = entryOf(book, 'cha')
    expect(cha.parents.map((p) => [p.label, p.number])).toEqual([
      ['father', '1.1'],
      ['mother', '1.2']
    ])
    expect(cha.spouses.map((s) => s.person.id)).toEqual(['me'])
    expect(cha.spouses[0]).toMatchObject({ label: 'wife', hasEntry: false })
    expect(cha.spouses[0].described).not.toBeNull()
    // birth order first; a sibling without one sorts after those who have it
    expect(groupsOf(cha)).toEqual([['all', null, ['con2', 'con1', 'con3']]])
    expect(cha.childGroups[0].children.map((c) => c.adopted)).toEqual([
      false,
      false,
      true
    ])
  })

  test('a couple of the family line keeps both entries, pointing to each other', () => {
    expect(entryOf(book, 'ong').spouses[0]).toMatchObject({
      number: '1.2',
      hasEntry: true,
      described: null
    })
    expect(entryOf(book, 'ba').spouses[0]).toMatchObject({
      number: '1.1',
      described: null
    })
  })

  test('every member is described once, and counted', () => {
    expect(describedIn(book).sort()).toEqual(persons.map((p) => p.id).sort())
    expect(book.generations.map((g) => countMembers(g.entries))).toEqual([
      2, 3, 3
    ])
  })

  test('members without a generation go to the unknown section, by birth', () => {
    expect(book.unknown.map((e) => e.person.id)).toEqual(['lac'])
  })

  test('missing birth order falls back to the birth year and name', () => {
    const a = person({
      id: 'a',
      full_name: 'Nguyễn Ả',
      generation: 4,
      birth_year: 1980
    })
    const b = person({
      id: 'b',
      full_name: 'Nguyễn B',
      generation: 4,
      birth_year: 1979
    })
    const noGenParent = person({
      id: 'gp',
      full_name: 'Nguyễn Gốc',
      generation: 3,
      birth_year: 1950
    })
    const book2 = buildLineageBook(
      [b, a, noGenParent],
      [rel('biological_child', 'gp', 'a'), rel('biological_child', 'gp', 'b')]
    )
    expect(book2.generations[0].entries.map((e) => e.person.id)).toEqual(['gp'])
    expect(book2.generations[1].entries.map((e) => e.person.id)).toEqual([
      'b',
      'a'
    ])
  })

  test('no members at all', () => {
    const empty = buildLineageBook([], [])
    expect(empty.generations).toEqual([])
    expect(empty.unknown).toEqual([])
    expect(empty.surname).toBeNull()
  })
})

describe('who is described where', () => {
  const man = (id: string, over: Partial<LineageBookPerson> = {}) =>
    person({ id, full_name: id, generation: 2, ...over })
  const woman = (id: string, over: Partial<LineageBookPerson> = {}) =>
    man(id, { gender: 'female', ...over })
  const inLaw = { is_in_law: true }

  /** Builds the book and checks what holds for every family. */
  const build = (
    persons: LineageBookPerson[],
    relationships: BookRelationshipRow[]
  ) => {
    const book = buildLineageBook(persons, relationships)
    expect(describedIn(book).sort()).toEqual(persons.map((p) => p.id).sort())
    expect(countMembers(entriesOf(book))).toBe(persons.length)
    const listed = new Set(
      entriesOf(book).flatMap((e) =>
        e.childGroups.flatMap((g) => g.children.map((c) => c.person.id))
      )
    )
    for (const r of relationships)
      if (r.type !== 'marriage') expect(listed).toContain(r.person_b)
    return book
  }

  test('children are grouped by the other parent when there are several spouses', () => {
    const book = build(
      [
        man('h'),
        woman('w1', { ...inLaw, birth_year: 1950 }),
        woman('w2', { ...inLaw, birth_year: 1960 }),
        man('a', { generation: 3 }),
        man('b', { generation: 3 }),
        man('c', { generation: 3 })
      ],
      [
        rel('marriage', 'h', 'w2'),
        rel('marriage', 'h', 'w1'),
        rel('biological_child', 'h', 'a'),
        rel('biological_child', 'w2', 'a'),
        rel('biological_child', 'h', 'b'),
        rel('biological_child', 'w1', 'b'),
        rel('biological_child', 'h', 'c')
      ]
    )
    expect(groupsOf(entryOf(book, 'h'))).toEqual([
      ['with', 'w1', ['b']],
      ['with', 'w2', ['a']],
      ['other', null, ['c']]
    ])
  })

  test('one spouse: only children known to be someone else’s stand apart', () => {
    const book = build(
      [
        man('h'),
        woman('w', inLaw),
        woman('ex', inLaw),
        man('ours', { generation: 3 }),
        man('unsaid', { generation: 3 }),
        man('hers', { generation: 3 }),
        man('before', { generation: 3 })
      ],
      [
        rel('marriage', 'h', 'w'),
        rel('biological_child', 'h', 'ours'),
        rel('biological_child', 'w', 'ours'),
        rel('biological_child', 'h', 'unsaid'),
        rel('biological_child', 'w', 'hers'),
        rel('biological_child', 'h', 'before'),
        rel('biological_child', 'ex', 'before')
      ]
    )
    expect(groupsOf(entryOf(book, 'h'))).toEqual([
      ['all', null, ['ours', 'unsaid']],
      ['with', 'ex', ['before']],
      ['of', 'w', ['hers']]
    ])
    // Not linked to a spouse: an entry of their own
    expect(entryOf(book, 'ex').person.is_in_law).toBe(true)
  })

  test('the birth parents of an adopted child are not the other parent', () => {
    const book = build(
      [
        man('h'),
        woman('w', inLaw),
        man('brother'),
        woman('wife', inLaw),
        man('kid', { generation: 3 })
      ],
      [
        rel('marriage', 'h', 'w'),
        rel('marriage', 'brother', 'wife'),
        rel('adopted_child', 'h', 'kid'),
        rel('biological_child', 'brother', 'kid'),
        rel('biological_child', 'wife', 'kid')
      ]
    )
    const { childGroups } = entryOf(book, 'h')
    expect(groupsOf(entryOf(book, 'h'))).toEqual([['all', null, ['kid']]])
    expect(childGroups[0].children[0].adopted).toBe(true)
    expect(entryOf(book, 'brother').childGroups[0].children[0].adopted).toBe(
      false
    )
  })

  test('an in-law married to two of the family is described in the first entry', () => {
    const book = build(
      [
        man('older', { birth_order: 1 }),
        man('younger', { birth_order: 2 }),
        woman('w', inLaw),
        man('kid', { generation: 3 })
      ],
      [
        rel('marriage', 'younger', 'w'),
        rel('marriage', 'older', 'w'),
        rel('biological_child', 'younger', 'kid'),
        rel('biological_child', 'w', 'kid')
      ]
    )
    const older = entryOf(book, 'older')
    expect(
      older.spouses[0].described?.otherSpouses.map((s) => s.number)
    ).toEqual(['2.2'])
    expect(older.childGroups).toEqual([])
    expect(entryOf(book, 'younger').spouses[0]).toMatchObject({
      described: null,
      number: '2.1',
      hasEntry: false
    })
    expect(groupsOf(entryOf(book, 'younger'))).toEqual([['all', null, ['kid']]])
  })

  test('two in-laws married to each other share an entry; a remarried one points back', () => {
    const book = build(
      [
        man('h'),
        woman('w', inLaw),
        man('second', inLaw),
        man('x', inLaw),
        woman('y', inLaw)
      ],
      [
        rel('marriage', 'h', 'w'),
        rel('marriage', 'w', 'second'),
        rel('marriage', 'x', 'y')
      ]
    )
    expect(entryOf(book, 'second').spouses[0]).toMatchObject({
      described: null,
      number: '2.1'
    })
    expect(entriesOf(book)).toHaveLength(3)
  })

  test('a spouse follows the entry whatever generation they are given', () => {
    const book = build(
      [
        man('h'),
        woman('later', { ...inLaw, generation: 3 }),
        woman('none', { ...inLaw, generation: null }),
        man('lost', { generation: null }),
        woman('known', { ...inLaw, generation: 4 })
      ],
      [
        rel('marriage', 'h', 'later'),
        rel('marriage', 'h', 'none'),
        rel('marriage', 'lost', 'known')
      ]
    )
    expect(book.generations.map((g) => g.generation)).toEqual([2])
    expect(entryOf(book, 'h').spouses).toHaveLength(2)
    expect(book.unknown.map((e) => e.number)).toEqual(['?.1'])
    expect(book.unknown[0].spouses[0].person.id).toBe('known')
  })

  test('children linked only to the in-law parent stay beside their siblings', () => {
    const book = build(
      [
        man('h1', { birth_order: 1 }),
        man('h2', { birth_order: 2 }),
        woman('w1', inLaw),
        man('a', { generation: 3, birth_order: 1 }),
        man('b', { generation: 3, birth_order: 2 }),
        man('c', { generation: 3, birth_order: 1 })
      ],
      [
        rel('marriage', 'h1', 'w1'),
        rel('biological_child', 'h1', 'a'),
        rel('biological_child', 'w1', 'b'),
        rel('biological_child', 'h2', 'c')
      ]
    )
    expect(book.generations[1].entries.map((e) => e.person.id)).toEqual([
      'a',
      'b',
      'c'
    ])
  })
})

describe('deathLunarDate', () => {
  test('stored lunar values win; the leap flag comes from the solar date', () => {
    const p = person({
      is_deceased: true,
      death_year: 2023,
      death_month: 4,
      death_day: 5,
      death_lunar_year: 2023,
      death_lunar_month: 2,
      death_lunar_day: 15
    })
    // 15/2 nhuận 2023 is 5/4/2023 (see the lunar calendar tests)
    expect(deathLunarDate(p)).toEqual({
      day: 15,
      month: 2,
      year: 2023,
      leap: true
    })
  })

  test('without stored lunar values the solar date is converted', () => {
    const p = person({
      is_deceased: true,
      death_year: 2020,
      death_month: 1,
      death_day: 10
    })
    const lunar = solarToLunar(2020, 1, 10)
    if (!lunar) throw new Error('solarToLunar returned null for a real date')
    expect(deathLunarDate(p)).toEqual(lunar)
  })

  test('a year alone gives none, a partial date too', () => {
    expect(
      deathLunarDate(person({ is_deceased: true, death_year: 2020 }))
    ).toBeNull()
    expect(
      deathLunarDate(
        person({ is_deceased: true, death_year: 2020, death_month: 3 })
      )
    ).toBeNull()
  })

  test('the leap flag needs the stored day and month to match the solar date', () => {
    const p = person({
      is_deceased: true,
      death_year: 2023,
      death_month: 4,
      death_day: 5,
      death_lunar_year: 2023,
      death_lunar_month: 10,
      death_lunar_day: 3
    })
    expect(deathLunarDate(p)).toEqual({
      day: 3,
      month: 10,
      year: 2023,
      leap: false
    })
  })

  test('a stored lunar date without a solar one is kept', () => {
    expect(
      deathLunarDate(
        person({
          is_deceased: true,
          death_lunar_month: 7,
          death_lunar_day: 9
        })
      )
    ).toMatchObject({ day: 9, month: 7, leap: false })
  })

  test('a living member or a member without dates has none', () => {
    expect(deathLunarDate(person({}))).toBeNull()
    expect(deathLunarDate(person({ is_deceased: true }))).toBeNull()
  })
})

describe('burialPlaceOf', () => {
  test('a deceased member with a burial place, trimmed', () => {
    expect(
      burialPlaceOf(
        person({ is_deceased: true, burial_place: '  Nghĩa trang X, xã Y ' })
      )
    ).toBe('Nghĩa trang X, xã Y')
  })

  test('none for the living, blank values or rows without the column', () => {
    expect(burialPlaceOf(person({ burial_place: 'Nghĩa trang X' }))).toBeNull()
    expect(
      burialPlaceOf(person({ is_deceased: true, burial_place: '  ' }))
    ).toBeNull()
    expect(burialPlaceOf(person({ is_deceased: true }))).toBeNull()
  })

  test('the book entry carries it', () => {
    const book = buildLineageBook(
      [
        person({
          id: 'a',
          generation: 1,
          is_deceased: true,
          burial_place: 'Nghĩa trang X'
        })
      ],
      []
    )
    expect(book.generations[0].entries[0].burialPlace).toBe('Nghĩa trang X')
  })
})

describe('spouse order', () => {
  test('same order as the tree: birth year, then created_at, not id', () => {
    const ps = [
      person({ id: 'h', generation: 1 }),
      person({ id: 'w1', gender: 'female', birth_year: 1950, is_in_law: true }),
      person({ id: 'w2', gender: 'female', is_in_law: true }),
      person({ id: 'w3', gender: 'female', is_in_law: true })
    ]
    const rels: BookRelationshipRow[] = [
      { ...rel('marriage', 'h', 'w3'), id: 'a', created_at: '2024-05-01' },
      { ...rel('marriage', 'h', 'w2'), id: 'b', created_at: '2020-01-01' },
      { ...rel('marriage', 'w1', 'h'), id: 'c', created_at: '2025-01-01' }
    ]
    const book = buildLineageBook(ps, rels)
    const entry = book.generations
      .flatMap((g) => g.entries)
      .find((e) => e.person.id === 'h')!
    const bookOrder = entry.spouses.map((s) => s.person.id)
    expect(bookOrder).toEqual(['w1', 'w2', 'w3'])
    const adj = buildAdjacencyLists(
      rels.map((r) => ({
        ...r,
        type: 'marriage',
        note: null,
        created_at: r.created_at ?? '',
        updated_at: ''
      })),
      new Map(ps.map((p) => [p.id, p as unknown as Person]))
    )
    expect(adj.spousesByPersonId.get('h')!.map((s) => s.person.id)).toEqual(
      bookOrder
    )
  })
})

describe('a tree imported without in-law marks, after the lineage tool', () => {
  test('the founding couple is one entry', () => {
    const unmarked = [
      person({ id: 'h', full_name: 'Nguyễn Tổ' }),
      person({ id: 'w', full_name: 'Trần Bà', gender: 'female' }),
      person({ id: 'son', full_name: 'Nguyễn Con' }),
      person({ id: 'sonWife', full_name: 'Lê Dâu', gender: 'female' })
    ]
    const rels = [
      rel('marriage', 'h', 'w'),
      rel('biological_child', 'h', 'son'),
      rel('biological_child', 'w', 'son'),
      rel('marriage', 'son', 'sonWife')
    ]
    const tool = [unmarked as Person[], rels as Relationship[]] as const
    const generations = computeGenerations(...tool)
    const inLaws = computeInLaws(...tool)
    const saved = unmarked.map((p) => ({
      ...p,
      generation: generations.get(p.id) ?? null,
      is_in_law: inLaws.get(p.id) ?? false
    }))

    const book = buildLineageBook(saved, rels)
    expect(entriesOf(book).map((e) => e.person.id)).toEqual(['h', 'son'])
    expect(describedIn(book)).toEqual(['h', 'w', 'son', 'sonWife'])
  })
})

describe('buildBookIndex', () => {
  const book = buildLineageBook(
    [
      person({ id: 'a', full_name: 'Lê Văn Đức', generation: 1 }),
      person({
        id: 'w',
        full_name: 'Trần Thị An',
        gender: 'female',
        is_in_law: true,
        generation: 1
      }),
      person({ id: 'b', full_name: 'Lê Văn An', generation: 2 }),
      person({ id: 'c', full_name: 'Lê Văn An', generation: 2 }),
      person({ id: 'u', full_name: 'Lê Thị Ánh' })
    ],
    [
      rel('marriage', 'a', 'w'),
      rel('biological_child', 'a', 'b'),
      rel('biological_child', 'a', 'c')
    ]
  )
  const index = buildBookIndex(book)

  test('lists every member once, spouses included', () => {
    expect(index.map((item) => item.id).sort()).toEqual(
      describedIn(book).sort()
    )
    expect(new Set(index.map((item) => item.id)).size).toBe(index.length)
    expect(index.find((item) => item.id === 'w')?.number).toBe('1.1')
  })

  test('sorts by given name in Vietnamese order, same names by the book', () => {
    expect(index.map((item) => `${item.name} ${item.number}`)).toEqual([
      'Lê Văn An 2.1',
      'Lê Văn An 2.2',
      'Trần Thị An 1.1',
      'Lê Thị Ánh ?.1',
      'Lê Văn Đức 1.1'
    ])
  })
})
