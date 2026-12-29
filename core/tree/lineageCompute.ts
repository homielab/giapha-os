import { Person, Relationship } from '@/core/types'

export function computeGenerations(
  persons: Person[],
  relationships: Relationship[]
): Map<string, number> {
  // Build child→parents map (only biological/adopted relationships)
  const childParents = new Map<string, string[]>()
  // Build parent→children map
  const parentChildren = new Map<string, string[]>()

  for (const r of relationships) {
    if (r.type === 'biological_child' || r.type === 'adopted_child') {
      // person_a = parent, person_b = child
      if (!childParents.has(r.person_b)) childParents.set(r.person_b, [])
      childParents.get(r.person_b)!.push(r.person_a)

      if (!parentChildren.has(r.person_a)) parentChildren.set(r.person_a, [])
      parentChildren.get(r.person_a)!.push(r.person_b)
    }
  }

  // Build marriage map: person → spouses
  const spouseMap = new Map<string, string[]>()
  for (const r of relationships) {
    if (r.type === 'marriage') {
      if (!spouseMap.has(r.person_a)) spouseMap.set(r.person_a, [])
      spouseMap.get(r.person_a)!.push(r.person_b)
      if (!spouseMap.has(r.person_b)) spouseMap.set(r.person_b, [])
      spouseMap.get(r.person_b)!.push(r.person_a)
    }
  }

  // Roots = persons who have NO parents AND NO spouses
  // (If they have a spouse, we'll try to get their generation from the spouse later or vice versa)
  const trueRoots = persons.filter(
    (p) => !childParents.has(p.id) && !spouseMap.has(p.id)
  )

  // Also include persons who have spouses, but neither they nor any of their spouses have parents
  // (to jumpstart disconnected families)
  const processedRoots = new Set(trueRoots.map((p) => p.id))
  for (const p of persons.filter(
    (p) => !childParents.has(p.id) && spouseMap.has(p.id)
  )) {
    const spouses = spouseMap.get(p.id) || []
    const anySpouseHasParents = spouses.some((sId) => childParents.has(sId))
    if (
      !anySpouseHasParents &&
      !processedRoots.has(p.id) &&
      !spouses.some((sId) => processedRoots.has(sId))
    ) {
      // If neither this person nor their spouse has parents, pick one as a root
      trueRoots.push(p)
      processedRoots.add(p.id)
    }
  }

  const genMap = new Map<string, number>()

  // BFS from roots
  const queue: Array<{ id: string; gen: number }> = trueRoots.map((r) => ({
    id: r.id,
    gen: 1
  }))

  // A real tree has at most one generation per person. Deeper paths only come
  // from a parent-child loop in the data, which would otherwise never stop.
  const maxGeneration = persons.length

  while (queue.length > 0) {
    const { id, gen } = queue.shift()!

    if (gen > maxGeneration) continue

    // Use the longest path (deepest generation)
    // If we've already found a path that makes this person an equal or deeper generation, stop
    if (genMap.has(id) && gen <= genMap.get(id)!) {
      continue
    }

    genMap.set(id, gen)

    // Propagate to children
    const children = parentChildren.get(id) || []
    for (const childId of children) {
      queue.push({ id: childId, gen: gen + 1 })
    }

    // Propagate to spouses to ensure they process their children too,
    // and they get an equal generation.
    const spouses = spouseMap.get(id) || []
    for (const spouseId of spouses) {
      // We don't want to endlessly loop between spouses, so only push if spouse has a smaller/no generation
      if (!genMap.has(spouseId) || gen > genMap.get(spouseId)!) {
        queue.push({ id: spouseId, gen: gen })
      }
    }
  }

  // Fallback for anyone missed (e.g. disconnected loops)
  // Assign generation to spouses based on their partner's generation
  let changed = true
  while (changed) {
    changed = false
    for (const p of persons) {
      if (genMap.has(p.id)) continue
      const spouses = spouseMap.get(p.id) || []
      for (const spouseId of spouses) {
        if (genMap.has(spouseId)) {
          genMap.set(p.id, genMap.get(spouseId)!)
          changed = true
          break
        }
      }
    }
  }

  // Persons not reachable from any root (orphaned or disconnected in-laws)
  // leave generation as null -- we don't assign them
  return genMap
}

export function computeInLaws(
  persons: Person[],
  relationships: Relationship[]
): Map<string, boolean> {
  // A person is an in-law if they have a spouse in the tree but no parents in the tree
  const childParents = new Map<string, string[]>()
  const spouseMap = new Map<string, string[]>()

  for (const r of relationships) {
    if (r.type === 'biological_child' || r.type === 'adopted_child') {
      if (!childParents.has(r.person_b)) childParents.set(r.person_b, [])
      childParents.get(r.person_b)!.push(r.person_a)
    } else if (r.type === 'marriage') {
      if (!spouseMap.has(r.person_a)) spouseMap.set(r.person_a, [])
      spouseMap.get(r.person_a)!.push(r.person_b)
      if (!spouseMap.has(r.person_b)) spouseMap.set(r.person_b, [])
      spouseMap.get(r.person_b)!.push(r.person_a)
    }
  }

  const byId = new Map(persons.map((p) => [p.id, p]))
  const isRoot = (id: string) => !childParents.has(id)
  /** No parents in the tree, but a spouse who has: married in, whatever is stored. */
  const marriedIntoAFamily = (id: string) =>
    isRoot(id) && (spouseMap.get(id) ?? []).some((s) => !isRoot(s))
  /** The husbands or wives of a founder who are founders too: the couple the rule decides. */
  const founderSpouses = (p: Person, gender: 'male' | 'female') =>
    (spouseMap.get(p.id) ?? [])
      .map((id) => byId.get(id))
      .filter(
        (s): s is Person =>
          s?.gender === gender && isRoot(s.id) && !marriedIntoAFamily(s.id)
      )
  /**
   * A founding husband is the family line, unless he is marked as married in and a
   * wife of his is not: that was entered on purpose and is kept. Looks at all his
   * wives at once, so a second run decides the same.
   */
  const husbandIsLine = (man: Person) =>
    !man.is_in_law || founderSpouses(man, 'female').every((w) => w.is_in_law)

  const inLawMap = new Map<string, boolean>()

  for (const p of persons) {
    // Parents in the tree: the family line.
    if (!isRoot(p.id)) {
      inLawMap.set(p.id, false)
      continue
    }
    const spouses = spouseMap.get(p.id) ?? []
    // A founder with no spouse is the family line.
    if (spouses.length === 0) {
      inLawMap.set(p.id, false)
      continue
    }
    if (spouses.some((id) => !isRoot(id))) {
      inLawMap.set(p.id, true)
      continue
    }

    // A couple of founders: one of the two is the family line, never neither.
    const wives = p.gender === 'male' ? founderSpouses(p, 'female') : []
    const husbands = p.gender === 'female' ? founderSpouses(p, 'male') : []
    if (wives.length > 0) {
      inLawMap.set(p.id, !husbandIsLine(p))
    } else if (husbands.length > 0) {
      // The wife married in; beside a husband kept as married in, she stays as stored.
      inLawMap.set(p.id, husbands.every(husbandIsLine) || p.is_in_law)
    } else {
      // Same gender, "other", or a spouse who married into another family: as stored.
      const isLine =
        !p.is_in_law ||
        (p.gender === 'male' &&
          spouses.every((id) => byId.get(id)?.gender !== 'male'))
      inLawMap.set(p.id, !isLine)
    }
  }

  return inLawMap
}
