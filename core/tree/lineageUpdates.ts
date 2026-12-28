import type { Person, Relationship } from '@/core/types'

import { computeBirthOrders } from './birthOrders'
import { computeGenerations, computeInLaws } from './lineageCompute'

export interface ComputedUpdate {
  id: string
  full_name: string
  old_generation: number | null
  new_generation: number | null
  old_birth_order: number | null
  new_birth_order: number | null
  old_is_in_law: boolean
  new_is_in_law: boolean
  gender: string
  changed: boolean
}

export interface LineagePreview {
  /** Everyone, those who change first. */
  updates: ComputedUpdate[]
  /** Children whose birth order the data leaves open, in the order of `updates`. */
  unclear: { id: string; full_name: string }[]
}

/**
 * What the lineage tool would save. A generation or a birth order it cannot work out keeps
 * the stored number; see `computeBirthOrders` for the ones it fills in and `renumber`.
 */
export function computeLineage(
  persons: Person[],
  relationships: Relationship[],
  options: { renumber?: boolean } = {}
): LineagePreview {
  const generations = computeGenerations(persons, relationships)
  const inLaws = computeInLaws(persons, relationships)
  const isInLaw = (p: Person) => inLaws.get(p.id) ?? false
  // With the in-law flags as they will be saved, so a second run finds nothing new.
  const { orders, unclear } = computeBirthOrders(
    persons.map((p) => ({ ...p, is_in_law: isInLaw(p) })),
    relationships,
    options
  )

  const updates = persons.map((p): ComputedUpdate => {
    const generation = generations.get(p.id) ?? p.generation
    const order = orders.get(p.id) ?? p.birth_order
    return {
      id: p.id,
      full_name: p.full_name,
      old_generation: p.generation,
      new_generation: generation,
      old_birth_order: p.birth_order,
      new_birth_order: order,
      old_is_in_law: p.is_in_law,
      new_is_in_law: isInLaw(p),
      gender: p.gender,
      changed:
        generation !== p.generation ||
        order !== p.birth_order ||
        isInLaw(p) !== p.is_in_law
    }
  })
  const last = Infinity
  updates.sort(
    (a, b) =>
      Number(b.changed) - Number(a.changed) ||
      compareNumbers(a.new_generation ?? last, b.new_generation ?? last) ||
      compareNumbers(a.new_birth_order ?? last, b.new_birth_order ?? last)
  )

  const open = new Set(unclear)
  return {
    updates,
    unclear: updates
      .filter((u) => open.has(u.id))
      .map(({ id, full_name }) => ({ id, full_name }))
  }
}

const compareNumbers = (a: number, b: number) => (a === b ? 0 : a < b ? -1 : 1)
