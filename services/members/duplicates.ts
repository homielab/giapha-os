import type { Gateway } from '@/connectors'
import { normalizeSearchText } from '@/core/members/search'
import { personsRepository } from '@/repositories'

export interface PossibleDuplicate {
  id: string
  full_name: string
  birth_year: number | null
}

/**
 * Finds members with the same name (ignoring accents, case and extra spaces)
 * and the same birth year; two members without a birth year match on the name
 * alone. Databases cannot compare names without accents, so the rows of that
 * birth year are read and compared here. Throws when the query fails.
 */
export async function findPossibleDuplicates(
  gateway: Gateway,
  fullName: string,
  birthYear: number | null
): Promise<PossibleDuplicate[]> {
  const name = normalizeSearchText(fullName)
  if (name === '') return []

  const rows = await personsRepository(gateway).listBornIn(birthYear, [
    'id',
    'full_name',
    'birth_year'
  ])
  return rows.filter((p) => normalizeSearchText(p.full_name) === name)
}
