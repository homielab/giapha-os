import { describe, expect, test } from 'bun:test'

import type { Person, Relationship } from '@/core/types'

import { computeBirthOrders } from './birthOrders'
import { computeLineage } from './lineageUpdates'

type Extra = Partial<Person>

const person = (id: string, extra: Extra = {}) =>
  ({
    id,
    full_name: id,
    gender: 'male',
    is_in_law: false,
    generation: null,
    birth_order: null,
    birth_year: null,
    birth_month: null,
    birth_day: null,
    ...extra
  }) as Person

const link = (
  parent: string,
  child: string,
  type: Relationship['type'] = 'biological_child'
) => ({ type, person_a: parent, person_b: child }) as Relationship

/** A father `p` and his children. */
function family(children: Record<string, Extra>) {
  const ids = Object.keys(children)
  return {
    persons: [person('p'), ...ids.map((id) => person(id, children[id]))],
    links: ids.map((id) => link('p', id))
  }
}

function numbers(
  { persons, links }: { persons: Person[]; links: Relationship[] },
  options?: { renumber?: boolean }
) {
  const { orders, unclear } = computeBirthOrders(persons, links, options)
  return { orders: Object.fromEntries(orders), unclear }
}

const born = (birth_year: number, birth_order: number | null = null) => ({
  birth_year,
  birth_order
})

describe('numbers already entered', () => {
  test('stay, also when only the youngest has a birth year', () => {
    const entered = family({
      d: { birth_order: 1 },
      c: { birth_order: 2 },
      b: { birth_order: 3 },
      a: born(1950, 4)
    })
    const kept = { orders: { d: 1, c: 2, b: 3, a: 4 }, unclear: [] }
    expect(numbers(entered)).toEqual(kept)
    expect(numbers(entered, { renumber: true })).toEqual(kept)
  })

  test('stay when they run against the birth dates', () => {
    const entered = family({ a: born(1990, 2), b: born(1995, 1) })
    expect(numbers(entered).orders).toEqual({ a: 2, b: 1 })
  })

  test('stay for an in-law and for a root', () => {
    const persons = [
      person('root', { birth_order: 3 }),
      person('wife', { gender: 'female', birth_order: 5 }),
      person('child', born(1990))
    ]
    const links = [link('root', 'wife', 'marriage'), link('root', 'child')]
    const { updates } = computeLineage(persons, links)
    const order = (id: string) =>
      updates.find((u) => u.id === id)!.new_birth_order
    expect([order('root'), order('wife'), order('child')]).toEqual([3, 5, 1])
  })
})

describe('missing numbers', () => {
  test('a family without any is numbered by birth date, adopted children too', () => {
    const { persons, links } = family({
      c: born(1995),
      b: { ...born(1990), birth_month: 6 },
      a: { ...born(1990), birth_month: 1 }
    })
    persons.push(person('adoptee', born(2000)))
    links.push(link('p', 'adoptee', 'adopted_child'))
    expect(numbers({ persons, links })).toEqual({
      orders: { a: 1, b: 2, c: 3, adoptee: 4 },
      unclear: []
    })
  })

  test('an only child is the first, with or without a birth date', () => {
    expect(numbers(family({ a: {} })).orders).toEqual({ a: 1 })
  })

  test('a family without all dates, or with the same date twice, is listed', () => {
    for (const other of [{}, born(1990)]) {
      const open = numbers(family({ a: born(1990), b: other, c: born(1995) }))
      expect(open).toEqual({ orders: {}, unclear: ['a', 'b', 'c'] })
    }
  })

  test('a gap between two numbers is filled when it fits exactly', () => {
    const fits = family({ a: born(1950, 1), b: born(1955), c: born(1960, 3) })
    expect(numbers(fits).orders).toEqual({ a: 1, b: 2, c: 3 })
    for (const last of [2, 4]) {
      const open = family({
        a: born(1950, 1),
        b: born(1955),
        c: born(1960, last)
      })
      expect(numbers(open)).toEqual({
        orders: { a: 1, c: last },
        unclear: ['b']
      })
    }
  })

  test('the youngest counts on; there is no place before the first', () => {
    const youngest = family({
      a: { birth_order: 1 },
      b: born(1950, 2),
      c: born(1960)
    })
    expect(numbers(youngest).orders).toEqual({ a: 1, b: 2, c: 3 })
    const eldest = family({ a: born(1940), b: born(1950, 1) })
    expect(numbers(eldest)).toEqual({ orders: { b: 1 }, unclear: ['a'] })
  })

  test('a numbered sibling without a date can leave the place open', () => {
    const open = family({
      a: born(1950, 1),
      b: { birth_order: 2 },
      c: born(1960)
    })
    expect(numbers(open)).toEqual({ orders: { a: 1, b: 2 }, unclear: ['c'] })
  })
})

describe('half-siblings', () => {
  // The father's children: a and b with the first wife, c with the second.
  const halves = (a: Extra, b: Extra, c: Extra) => {
    const { persons, links } = family({ a, b, c })
    return {
      persons: [...persons, person('w1'), person('w2')],
      links: [...links, link('w1', 'a'), link('w1', 'b'), link('w2', 'c')]
    }
  }

  test('without numbers they count through the parent with more children', () => {
    const empty = halves(born(1950), born(1955), born(1960))
    expect(numbers(empty).orders).toEqual({ a: 1, b: 2, c: 3 })
  })

  test('numbers per mother stay, also when numbering again', () => {
    const perMother = halves(born(1950, 1), born(1955, 2), born(1960, 1))
    for (const renumber of [false, true])
      expect(numbers(perMother, { renumber })).toEqual({
        orders: { a: 1, b: 2, c: 1 },
        unclear: []
      })
  })

  test('a number that fits one parent but not the other is not filled in', () => {
    // The mother's elder children push x to 3, past y in the father's family.
    const { persons, links } = family({ x: born(1950), y: born(1955) })
    persons.push(person('m'), person('q', born(1940)), person('r', born(1945)))
    links.push(link('m', 'q'), link('m', 'r'), link('m', 'x'))
    const { orders, unclear } = numbers({ persons, links })
    expect(orders.x).toBeUndefined()
    expect(unclear).toContain('x')
  })
})

describe('numbering again by birth date', () => {
  test('replaces the numbers of fully dated families only', () => {
    const { persons, links } = family({ a: born(1990, 2), b: born(1995, 1) })
    persons.push(
      person('q'),
      person('c', born(1990, 2)),
      person('d', { birth_order: 1 })
    )
    links.push(link('q', 'c'), link('q', 'd'))
    expect(numbers({ persons, links }, { renumber: true }).orders).toEqual({
      a: 1,
      b: 2,
      c: 2,
      d: 1
    })
  })
})

describe('the preview of the lineage tool', () => {
  test('a generation it cannot work out keeps the stored one', () => {
    // A loop without a root: nobody to count from.
    const persons = [person('x', { generation: 4 }), person('y')]
    const { updates } = computeLineage(persons, [
      link('x', 'y'),
      link('y', 'x')
    ])
    expect(updates.find((u) => u.id === 'x')!.new_generation).toBe(4)
    expect(updates.find((u) => u.id === 'y')!.new_generation).toBeNull()
  })

  test('a second run changes nothing, whatever the tree', () => {
    // A small seeded generator: the same trees on every run.
    let seed = 7
    const pick = (n: number) => {
      seed = (seed * 48271) % 2147483647
      return seed % n
    }
    for (let round = 0; round < 400; round++) {
      const persons = Array.from({ length: 10 }, (_, i) =>
        person(`${i}`, {
          gender: pick(2) ? 'male' : 'female',
          is_in_law: pick(5) === 0,
          birth_year: pick(4) ? 1900 + pick(12) : null,
          birth_order: pick(3) ? null : 1 + pick(5)
        })
      )
      const links = Array.from({ length: 12 }, () => {
        const parent = pick(9)
        const child = parent + 1 + pick(9 - parent)
        return link(
          `${parent}`,
          `${child}`,
          pick(5) ? 'biological_child' : 'marriage'
        )
      })
      for (const renumber of [false, true]) {
        const first = computeLineage(persons, links, { renumber })
        const saved = persons.map((p) => {
          const u = first.updates.find((x) => x.id === p.id)!
          if (!renumber && p.birth_order !== null)
            expect(u.new_birth_order).toBe(p.birth_order)
          return {
            ...p,
            generation: u.new_generation,
            birth_order: u.new_birth_order,
            is_in_law: u.new_is_in_law
          }
        })
        const second = computeLineage(saved, links, { renumber })
        expect(second.updates.filter((u) => u.changed)).toEqual([])
        expect(second.unclear.map((p) => p.id).sort()).toEqual(
          first.unclear.map((p) => p.id).sort()
        )
      }
    }
  })
})
