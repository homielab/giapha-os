interface ImportedTree {
  persons: { generation?: number | null; is_in_law?: boolean | null }[]
  relationships: { type: string }[]
}

/**
 * Whether a tree read from a GEDCOM file still needs the lineage order tool: nobody in it
 * has a generation, or it has marriages and nobody is marked as married in. That is a
 * file from another program; one this app exported carries both.
 */
export function needsLineageOrder({
  persons,
  relationships
}: ImportedTree): boolean {
  if (persons.length === 0) return false
  const noGenerations = persons.every((person) => person.generation == null)
  const noInLaws =
    relationships.some((relationship) => relationship.type === 'marriage') &&
    !persons.some((person) => person.is_in_law)
  return noGenerations || noInLaws
}
