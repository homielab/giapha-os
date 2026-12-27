'use server'

import { getGateway } from '@/connectors/cloud/serverConnector'
import { getIsAdmin } from '@/connectors/cloud/serverSession'
import { getServerTranslations } from '@/lib/i18n/server'
import { personsRepository, relationshipsRepository } from '@/repositories'
import {
  DUPLICATE_SCAN_PERSON_COLUMNS,
  groupPossibleDuplicates,
  type DuplicateGroup,
  type DuplicateScanPerson,
  type DuplicateScanRelationship
} from '@/utils/duplicatePeople'
import { RELATIONSHIP_FIELDS } from '@/utils/personColumns'

/** Groups returned to the page; the rest are only counted. */
const MAX_DUPLICATE_GROUPS = 200

export interface DuplicateScanResult {
  groups: DuplicateGroup[]
  /** Groups found beyond `MAX_DUPLICATE_GROUPS`. */
  remaining: number
}

/**
 * Scans the whole tree for members that may be the same person. Read-only
 * (two selects, nothing is written); admins only.
 */
export async function scanPossibleDuplicates(): Promise<
  DuplicateScanResult | { error: string }
> {
  const [{ t }, isAdmin] = await Promise.all([
    getServerTranslations(),
    getIsAdmin()
  ])
  if (!isAdmin) return { error: t('dataAccessDenied') }

  let persons: DuplicateScanPerson[]
  let relationships: DuplicateScanRelationship[]
  try {
    const gateway = await getGateway()
    ;[persons, relationships] = await Promise.all([
      personsRepository(gateway).list(DUPLICATE_SCAN_PERSON_COLUMNS),
      relationshipsRepository(gateway).list(RELATIONSHIP_FIELDS)
    ])
  } catch (err) {
    return { error: err instanceof Error ? err.message : String(err) }
  }

  const groups = groupPossibleDuplicates(persons, relationships)
  return {
    groups: groups.slice(0, MAX_DUPLICATE_GROUPS),
    remaining: Math.max(0, groups.length - MAX_DUPLICATE_GROUPS)
  }
}
