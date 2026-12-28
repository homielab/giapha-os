import type { Gateway } from '@/connectors'
import { Person, RelationshipType } from '@/core/types'
import { personsRepository, relationshipsRepository } from '@/repositories'
import {
  DatedPerson,
  RelationshipLink,
  RelationshipValidationError,
  relationshipWarning,
  RelationshipWarningError,
  validateRelationship
} from '@/utils/relationshipValidation'
import {
  PersonNotUpdatedError,
  RelationshipNotDeletedError
} from '@/utils/writeErrors'

import {
  AddRelationshipResult,
  errorMessage,
  NewRelationshipInput,
  RelationshipDirection
} from './shared'

// Deletes a relationship. A refused delete removes no row and raises no
// error, so zero removed rows throws RelationshipNotDeletedError.
export async function deleteRelationship(
  gateway: Gateway,
  relationshipId: string
): Promise<void> {
  const removed = await relationshipsRepository(gateway).remove(relationshipId)
  if (!removed) throw new RelationshipNotDeletedError()
}

// Inserts a relationship between the current person and a target, then
// auto-fills the target's generation/is_in_law when still unset. Throws when
// the relationship itself is not saved.
export async function addRelationshipWithTargetSync(
  gateway: Gateway,
  input: NewRelationshipInput
): Promise<AddRelationshipResult> {
  const { personId, selectedTargetId, direction, relType, note } = input

  let personA = personId
  let personB = selectedTargetId

  if (direction === 'parent') {
    personA = selectedTargetId
    personB = personId
  } else if (direction === 'child') {
    personA = personId
    personB = selectedTargetId
  }

  let type: RelationshipType = 'biological_child'
  if (direction === 'spouse') type = 'marriage'
  else if (relType === 'adopted_child') type = 'adopted_child'

  const candidate = { person_a: personA, person_b: personB, type }
  const context = await loadRelationshipContext(gateway, candidate)
  const invalid = validateRelationship(
    context.persons,
    context.relationships,
    candidate
  )
  if (invalid) throw new RelationshipValidationError(invalid)
  const warning = relationshipWarning(
    context.persons,
    candidate,
    context.relationships
  )
  if (warning && !input.acceptWarnings)
    throw new RelationshipWarningError(warning)

  await relationshipsRepository(gateway).create([
    { ...candidate, note: note ? note : null }
  ])

  const targetUpdateError = await autoUpdateTargetProperties(
    gateway,
    selectedTargetId,
    direction,
    input.person
  )
  return { targetUpdateError }
}

const LINK_COLUMNS = ['person_a', 'person_b', 'type'] as const

// Loads birth dates, direct links, and (for parent links) descendant links.
async function loadRelationshipContext(
  gateway: Gateway,
  candidate: RelationshipLink
): Promise<{ persons: DatedPerson[]; relationships: RelationshipLink[] }> {
  const personsRepo = personsRepository(gateway)
  const links = relationshipsRepository(gateway)
  const pair = [candidate.person_a, candidate.person_b]

  const isParentLink = candidate.type !== 'marriage'
  const [pairPersons, between, parents] = await Promise.all([
    personsRepo.listByIds(pair, [
      'id',
      'gender',
      'birth_year',
      'birth_month',
      'birth_day',
      'death_year',
      'death_month',
      'death_day'
    ]),
    links.listBetween(pair, LINK_COLUMNS),
    // Existing biological parents of the child, for the two-parent check;
    // of both spouses for a marriage, for the sibling check.
    links.listParentLinks(
      isParentLink ? [candidate.person_b] : pair,
      LINK_COLUMNS,
      ['biological_child']
    )
  ])

  const relationships: RelationshipLink[] = [...between]
  const persons: DatedPerson[] = [...pairPersons]

  // Other parents of the child: their gender decides a second same-gender one.
  const otherParents: string[] = []
  for (const row of parents) {
    // A link between the pair is already in `between`.
    if (pair.includes(row.person_a) && pair.includes(row.person_b)) continue
    relationships.push(row)
    if (!pair.includes(row.person_a)) otherParents.push(row.person_a)
  }
  if (candidate.type === 'biological_child' && otherParents.length === 1) {
    persons.push(
      ...(await personsRepo.listByIds(otherParents, [
        'id',
        'gender',
        'birth_year'
      ]))
    )
  }

  if (candidate.type !== 'marriage') {
    const seen = new Set<string>([candidate.person_b])
    let frontier = [candidate.person_b]
    while (frontier.length > 0 && !seen.has(candidate.person_a)) {
      const next: string[] = []
      for (const row of await links.listChildLinks(frontier, LINK_COLUMNS)) {
        relationships.push(row)
        if (!seen.has(row.person_b)) {
          seen.add(row.person_b)
          next.push(row.person_b)
        }
      }
      frontier = next
    }
  }

  return { persons, relationships }
}

// Auto-update target person generation and is_in_law if currently missing.
// Returns the error message when reading or updating the target failed.
async function autoUpdateTargetProperties(
  gateway: Gateway,
  selectedTargetId: string,
  direction: RelationshipDirection,
  person: Person
): Promise<string | PersonNotUpdatedError | null> {
  try {
    const persons = personsRepository(gateway)
    const targetPerson = await persons.get(selectedTargetId, [
      'generation',
      'is_in_law'
    ])
    if (!targetPerson) return new PersonNotUpdatedError()

    if (targetPerson.generation == null || targetPerson.is_in_law == null) {
      const updates: { generation?: number; is_in_law?: boolean } = {}

      if (targetPerson.generation == null && person.generation != null) {
        if (direction === 'child') updates.generation = person.generation + 1
        else if (direction === 'parent')
          updates.generation = person.generation - 1
        else if (direction === 'spouse') updates.generation = person.generation
      }

      if (targetPerson.is_in_law == null) {
        if (direction === 'child' || direction === 'parent')
          updates.is_in_law = false
        else if (direction === 'spouse')
          updates.is_in_law = person.is_in_law !== true
      }

      if (Object.keys(updates).length > 0) {
        const updated = await persons.update(selectedTargetId, updates)
        if (!updated) return new PersonNotUpdatedError()
      }
    }
    return null
  } catch (err) {
    return errorMessage(err)
  }
}
