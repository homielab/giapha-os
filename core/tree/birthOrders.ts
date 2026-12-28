import {
  compareBirth,
  compareKnownBirth,
  type BirthSortable
} from '@/core/members/compareBirth'
import type { Person, Relationship } from '@/core/types'

type Child = BirthSortable & Pick<Person, 'is_in_law'>
type Orders = Map<string, number>

export interface BirthOrders {
  /** The number of everyone who has one, stored or filled in. */
  orders: Orders
  /** Children without a number whose place the birth dates leave open: someone has to say. */
  unclear: string[]
}

/** Whether every two of them have birth dates that say who came first. */
const allDated = (children: Child[]) =>
  children.every((a, i) =>
    children.slice(i + 1).every((b) => compareKnownBirth(a, b) !== 0)
  )

/** Whether the numbers differ from each other and none runs against the birth dates. */
function numbersAgree(children: Child[], orders: Orders): boolean {
  const numbered = children.filter((c) => orders.has(c.id))
  return numbered.every((a, i) =>
    numbered.slice(i + 1).every((b) => {
      const byNumber = orders.get(a.id)! - orders.get(b.id)!
      return byNumber !== 0 && byNumber * compareKnownBirth(a, b) >= 0
    })
  )
}

/**
 * Numbers for the children of one parent who have none, or null when one of them has no
 * clear place. The numbers around them stay, so those between two numbered siblings must
 * fill the gap exactly; those after the last one count on from it.
 */
function placeMissing(children: Child[], orders: Orders): Orders | null {
  const missing = children
    .filter((c) => !orders.has(c.id))
    .sort((a, b) => compareBirth(a, b, { useOrder: false }))
  if (!allDated(missing) || !numbersAgree(children, orders)) return null

  const numbered = children.filter((c) => orders.has(c.id))
  // Those who share the same numbered neighbours, by the number before them.
  const gaps = new Map<number, { end: number; ids: string[] }>()
  for (const child of missing) {
    let start = 0
    let end = Infinity
    const undecided: number[] = []
    for (const sibling of numbered) {
      const number = orders.get(sibling.id)!
      const born = compareKnownBirth(sibling, child)
      if (born < 0) start = Math.max(start, number)
      else if (born > 0) end = Math.min(end, number)
      else undecided.push(number)
    }
    // A sibling without a date is still placed by a number outside the gap.
    if (undecided.some((number) => number > start && number < end)) return null
    const gap = gaps.get(start) ?? { end, ids: [] }
    gap.ids.push(child.id)
    gaps.set(start, gap)
  }

  const placed: Orders = new Map()
  for (const [start, { end, ids }] of gaps) {
    if (end !== Infinity && end - start - 1 !== ids.length) return null
    ids.forEach((id, i) => placed.set(id, start + 1 + i))
  }
  return placed
}

/**
 * New numbers by birth date for the families where the dates say it all: every child has a
 * birth year, no two dates are the same, and all have the same recorded parents. With
 * half-siblings the numbers may count per mother or per father, so they stay.
 */
function renumbered(
  childrenOf: Map<string, Set<Child>>,
  parentsOf: Map<string, Set<string>>
): Orders {
  const families = new Map<string, Child[]>()
  for (const child of new Set(
    [...childrenOf.values()].flatMap((c) => [...c])
  )) {
    const key = [...parentsOf.get(child.id)!].sort().join()
    families.set(key, [...(families.get(key) ?? []), child])
  }

  const orders: Orders = new Map()
  for (const children of families.values()) {
    // No parent of theirs has a child with someone else.
    const only = [...parentsOf.get(children[0].id)!].every(
      (parent) => childrenOf.get(parent)!.size === children.length
    )
    if (!only || children.some((c) => c.birth_year == null)) continue
    if (!allDated(children)) continue
    children.sort((a, b) => compareBirth(a, b, { useOrder: false }))
    children.forEach((c, i) => orders.set(c.id, i + 1))
  }
  return orders
}

/**
 * The birth order of every child. A stored number is never changed, only missing ones are
 * filled in from the birth dates, where these leave one place. `renumber` numbers the
 * families with complete dates again first. In-laws are not counted. Running it on its own
 * result changes nothing.
 */
export function computeBirthOrders(
  persons: Child[],
  relationships: Pick<Relationship, 'type' | 'person_a' | 'person_b'>[],
  { renumber = false }: { renumber?: boolean } = {}
): BirthOrders {
  const orders: Orders = new Map()
  for (const p of persons)
    if (p.birth_order != null) orders.set(p.id, p.birth_order)

  const personsById = new Map(persons.map((p) => [p.id, p]))
  const childrenOf = new Map<string, Set<Child>>()
  const parentsOf = new Map<string, Set<string>>()
  for (const { type, person_a: parent, person_b } of relationships) {
    if (type !== 'biological_child' && type !== 'adopted_child') continue
    const child = personsById.get(person_b)
    if (!child || child.is_in_law) continue
    if (!childrenOf.has(parent)) childrenOf.set(parent, new Set())
    childrenOf.get(parent)!.add(child)
    if (!parentsOf.has(child.id)) parentsOf.set(child.id, new Set())
    parentsOf.get(child.id)!.add(parent)
  }
  const families = [...childrenOf.values()].map((children) => [...children])

  if (renumber)
    for (const [id, order] of renumbered(childrenOf, parentsOf))
      orders.set(id, order)

  // A number filled in for one parent can settle a place for the other, so go on until
  // nothing is added.
  for (;;) {
    const found: Orders = new Map()
    const open = new Set<string>()
    for (const children of families) {
      const placed = placeMissing(children, orders)
      for (const { id } of children) {
        if (orders.has(id)) continue
        const order = placed?.get(id)
        // With each parent a child may have another place: the larger number wins.
        if (order === undefined) open.add(id)
        else found.set(id, Math.max(order, found.get(id) ?? 0))
      }
    }
    for (const id of open) found.delete(id)

    // The larger number must fit the siblings of the other parent too.
    let dropped = true
    while (dropped) {
      dropped = false
      const next = new Map([...orders, ...found])
      for (const children of families) {
        const added = children.filter((c) => found.has(c.id))
        if (added.length === 0 || numbersAgree(children, next)) continue
        for (const { id } of added) {
          found.delete(id)
          next.delete(id)
        }
        dropped = true
      }
    }
    if (found.size === 0) break
    for (const [id, order] of found) orders.set(id, order)
  }

  return {
    orders,
    unclear: [...parentsOf.keys()].filter((id) => !orders.has(id))
  }
}
