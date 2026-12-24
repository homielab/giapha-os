import type { Gateway } from '@/connectors'
import { personsRepository, relationshipsRepository } from '@/repositories'
import type { LinkedRelative } from '@/utils/relationshipValidation'

const RELATIVE_COLUMNS = [
  'id',
  'full_name',
  'gender',
  'birth_year',
  'birth_month',
  'birth_day',
  'death_year',
  'death_month',
  'death_day'
] as const

export interface SavedRelatives {
  parents: LinkedRelative[]
  children: LinkedRelative[]
}

/**
 * Loads the parents and children of a saved member (adopted ones flagged).
 * Throws when a query fails.
 */
export async function loadSavedRelatives(
  gateway: Gateway,
  personId: string
): Promise<SavedRelatives> {
  const relationships = relationshipsRepository(gateway)
  const [asParent, asChild] = await Promise.all([
    relationships.listChildLinks([personId], ['person_b', 'type']),
    relationships.listParentLinks([personId], ['person_a', 'type'])
  ])

  // A relative linked twice counts as adopted only when every link is.
  const link = (rows: { id: string; type: string }[]) => {
    const ids = new Map<string, boolean>()
    for (const row of rows) {
      const adopted = row.type === 'adopted_child'
      ids.set(row.id, (ids.get(row.id) ?? true) && adopted)
    }
    return ids
  }
  const childIds = link(asParent.map((r) => ({ id: r.person_b, type: r.type })))
  const parentIds = link(asChild.map((r) => ({ id: r.person_a, type: r.type })))
  if (childIds.size === 0 && parentIds.size === 0)
    return { parents: [], children: [] }

  const relatives: LinkedRelative[] = await personsRepository(
    gateway
  ).listByIds([...parentIds.keys(), ...childIds.keys()], RELATIVE_COLUMNS)

  return {
    parents: relatives
      .filter((p) => parentIds.has(p.id))
      .map((p) => ({ ...p, adopted: parentIds.get(p.id) })),
    children: relatives
      .filter((p) => childIds.has(p.id))
      .map((p) => ({ ...p, adopted: childIds.get(p.id) }))
  }
}
