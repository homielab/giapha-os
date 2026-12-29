import { describe, expect, test } from 'bun:test'

import { Person, Relationship } from '@/core/types'

import { computeGenerations, computeInLaws } from './lineageCompute'

function person(
  id: string,
  gender: Person['gender'],
  extra: Partial<Person> = {}
): Person {
  return { id, full_name: id, gender, is_in_law: false, ...extra } as Person
}

function rel(type: Relationship['type'], a: string, b: string): Relationship {
  return {
    id: `${type}-${a}-${b}`,
    type,
    person_a: a,
    person_b: b,
    created_at: '',
    updated_at: ''
  }
}

const flags = (inLaws: Map<string, boolean>) => Object.fromEntries(inLaws)

// Three generations: grandparents, their son (married to an in-law) and
// aunt, then the son's two children and an adopted child.
const persons = [
  person('grandpa', 'male', { birth_year: 1930 }),
  person('grandma', 'female', { birth_year: 1932, is_in_law: true }),
  person('dad', 'male', { birth_year: 1960 }),
  person('aunt', 'female', { birth_year: 1962 }),
  person('mom', 'female', { birth_year: 1963, is_in_law: true }),
  person('son', 'male', { birth_year: 1990 }),
  person('daughter', 'female', { birth_year: 1985 }),
  person('adoptee', 'male', { birth_year: 1995 })
]

const relationships = [
  rel('marriage', 'grandpa', 'grandma'),
  rel('biological_child', 'grandpa', 'dad'),
  rel('biological_child', 'grandma', 'dad'),
  rel('biological_child', 'grandpa', 'aunt'),
  rel('biological_child', 'grandma', 'aunt'),
  rel('marriage', 'dad', 'mom'),
  rel('biological_child', 'dad', 'son'),
  rel('biological_child', 'mom', 'son'),
  rel('biological_child', 'dad', 'daughter'),
  rel('biological_child', 'mom', 'daughter'),
  rel('adopted_child', 'dad', 'adoptee')
]

describe('computeGenerations', () => {
  test('numbers a three-generation tree from the root couple', () => {
    const gens = computeGenerations(persons, relationships)
    expect(Object.fromEntries(gens)).toEqual({
      grandpa: 1,
      grandma: 1,
      dad: 2,
      aunt: 2,
      mom: 2,
      son: 3,
      daughter: 3,
      adoptee: 3
    })
  })

  test('an adopted child gets the generation below the parent', () => {
    const gens = computeGenerations(persons, relationships)
    expect(gens.get('adoptee')).toBe(gens.get('dad')! + 1)
  })

  test('an in-law takes the spouse generation', () => {
    const gens = computeGenerations(persons, relationships)
    expect(gens.get('mom')).toBe(gens.get('dad'))
  })

  test('a person without any relationship is generation 1', () => {
    const gens = computeGenerations([person('alone', 'male')], [])
    expect(gens.get('alone')).toBe(1)
  })

  test('uses the deepest path when parents are in different generations', () => {
    const ps = [
      person('a', 'male'),
      person('b', 'male'),
      person('c', 'female'),
      person('d', 'male')
    ]
    const rs = [
      rel('biological_child', 'a', 'b'),
      rel('biological_child', 'a', 'c'),
      rel('biological_child', 'b', 'c'),
      rel('biological_child', 'c', 'd')
    ]
    const gens = computeGenerations(ps, rs)
    expect(gens.get('c')).toBe(3)
    expect(gens.get('d')).toBe(4)
  })

  test('a parent-child loop below a root does not hang', () => {
    const ps = [
      person('root', 'male'),
      person('x', 'male'),
      person('y', 'male')
    ]
    const rs = [
      rel('biological_child', 'root', 'x'),
      rel('biological_child', 'x', 'y'),
      rel('biological_child', 'y', 'x')
    ]
    const gens = computeGenerations(ps, rs)
    expect(gens.get('root')).toBe(1)
    expect(gens.get('x')).toBeLessThanOrEqual(ps.length)
    expect(gens.get('y')).toBeLessThanOrEqual(ps.length)
  })

  test('a loop with no root leaves its members without a generation', () => {
    const ps = [person('x', 'male'), person('y', 'male')]
    const rs = [
      rel('biological_child', 'x', 'y'),
      rel('biological_child', 'y', 'x')
    ]
    expect(computeGenerations(ps, rs).size).toBe(0)
  })
})

describe('computeInLaws', () => {
  test('a spouse without parents of someone with parents is an in-law', () => {
    const inLaws = computeInLaws(persons, relationships)
    expect(inLaws.get('mom')).toBe(true)
    expect(inLaws.get('dad')).toBe(false)
    expect(inLaws.get('son')).toBe(false)
    expect(inLaws.get('adoptee')).toBe(false)
  })

  test('in a root couple the husband is the bloodline when both are flagged', () => {
    const ps = [
      person('h', 'male', { is_in_law: true }),
      person('w', 'female', { is_in_law: true })
    ]
    const inLaws = computeInLaws(ps, [rel('marriage', 'h', 'w')])
    expect(inLaws.get('h')).toBe(false)
    expect(inLaws.get('w')).toBe(true)
  })

  test('in a root couple the saved bloodline flag is kept', () => {
    const inLaws = computeInLaws(persons, relationships)
    expect(inLaws.get('grandpa')).toBe(false)
    expect(inLaws.get('grandma')).toBe(true)

    const ps = [
      person('h', 'male', { is_in_law: true }),
      person('w', 'female', { is_in_law: false })
    ]
    const swapped = computeInLaws(ps, [rel('marriage', 'h', 'w')])
    expect(swapped.get('w')).toBe(false)
  })

  test('unmarked founders: the wife married in, the husband did not', () => {
    const ps = [
      person('h', 'male'),
      person('w', 'female'),
      person('son', 'male'),
      person('sonWife', 'female')
    ]
    const rs = [
      rel('marriage', 'h', 'w'),
      rel('biological_child', 'h', 'son'),
      rel('biological_child', 'w', 'son'),
      rel('marriage', 'son', 'sonWife')
    ]
    expect(flags(computeInLaws(ps, rs))).toEqual({
      h: false,
      w: true,
      son: false,
      sonWife: true
    })
  })

  test('a founding couple with one of them marked is kept, both ways', () => {
    const couple = (husband: boolean, wife: boolean) =>
      flags(
        computeInLaws(
          [
            person('h', 'male', { is_in_law: husband }),
            person('w', 'female', { is_in_law: wife })
          ],
          [rel('marriage', 'w', 'h')]
        )
      )
    expect(couple(false, true)).toEqual({ h: false, w: true })
    expect(couple(true, false)).toEqual({ h: true, w: false })
  })

  test('each wife of an unmarked founder married in', () => {
    const ps = [
      person('h', 'male'),
      person('w1', 'female'),
      person('w2', 'female')
    ]
    const rs = [rel('marriage', 'h', 'w1'), rel('marriage', 'w2', 'h')]
    expect(flags(computeInLaws(ps, rs))).toEqual({
      h: false,
      w1: true,
      w2: true
    })
  })

  test('a husband entered as married in beside a family-line wife is kept, other wives too', () => {
    const rs = [rel('marriage', 'h', 'w1'), rel('marriage', 'h', 'w2')]
    const wives = (w1: boolean, w2: boolean) =>
      flags(
        computeInLaws(
          [
            person('h', 'male', { is_in_law: true }),
            person('w1', 'female', { is_in_law: w1 }),
            person('w2', 'female', { is_in_law: w2 })
          ],
          rs
        )
      )
    expect(wives(false, true)).toEqual({ h: true, w1: false, w2: true })
    expect(wives(true, false)).toEqual({ h: true, w1: true, w2: false })
    expect(wives(false, false)).toEqual({ h: true, w1: false, w2: false })
    expect(wives(true, true)).toEqual({ h: false, w1: true, w2: true })
  })

  // Two in-laws may be married to each other only when one of them has another
  // spouse of the family line: a man who married in and has a second wife.
  test('no founding couple is left with two in-laws and no family line, and a second run agrees', () => {
    const rs = [
      rel('marriage', 'h', 'w1'),
      rel('marriage', 'h', 'w2'),
      rel('marriage', 'h', 'w3'),
      rel('marriage', 'h2', 'w2')
    ]
    const ids = ['h', 'w1', 'w2', 'w3', 'h2']
    for (let marks = 0; marks < 1 << ids.length; marks++) {
      const ps = ids.map((id, i) =>
        person(id, id.startsWith('h') ? 'male' : 'female', {
          is_in_law: Boolean(marks & (1 << i))
        })
      )
      const first = computeInLaws(ps, rs)
      const hasLineSpouse = (id: string) =>
        rs.some(
          (r) =>
            (r.person_a === id && !first.get(r.person_b)) ||
            (r.person_b === id && !first.get(r.person_a))
        )
      for (const r of rs)
        expect([
          marks,
          r.person_a,
          r.person_b,
          first.get(r.person_a) &&
            first.get(r.person_b) &&
            !hasLineSpouse(r.person_a) &&
            !hasLineSpouse(r.person_b)
        ]).toEqual([marks, r.person_a, r.person_b, false])
      const saved = ps.map((p) => ({ ...p, is_in_law: first.get(p.id)! }))
      expect(flags(computeInLaws(saved, rs))).toEqual(flags(first))
    }
  })

  test('founders of the same gender, or of gender "other", stay as stored', () => {
    const same = [person('a', 'female'), person('b', 'female')]
    expect(flags(computeInLaws(same, [rel('marriage', 'a', 'b')]))).toEqual({
      a: false,
      b: false
    })
    const other = [
      person('a', 'other', { is_in_law: true }),
      person('b', 'female')
    ]
    expect(flags(computeInLaws(other, [rel('marriage', 'a', 'b')]))).toEqual({
      a: true,
      b: false
    })
  })

  test('a person with no parents and no spouse is not an in-law', () => {
    const inLaws = computeInLaws([person('alone', 'female')], [])
    expect(inLaws.get('alone')).toBe(false)
  })
})
