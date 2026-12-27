'use server'

import { getGateway } from '@/connectors/cloud/serverConnector'
import { getIsAdmin } from '@/connectors/cloud/serverSession'
import { getServerTranslations } from '@/lib/i18n/server'
import { personsRepository, relationshipsRepository } from '@/repositories'
import {
  DATA_CHECK_KINDS,
  DATA_CHECK_PERSON_COLUMNS,
  runDataChecks,
  type DataCheckFinding,
  type DataCheckKind,
  type DataCheckPerson,
  type DataCheckRelationship
} from '@/utils/dataChecks'
import { RELATIONSHIP_FIELDS } from '@/utils/personColumns'

/** Findings of one kind returned to the page; the rest are only counted. */
const MAX_FINDINGS_PER_KIND = 200

export interface DataCheckResult {
  /** At most `MAX_FINDINGS_PER_KIND` of each kind. */
  findings: DataCheckFinding[]
  /** Every finding of each kind, shown or not. */
  counts: Record<DataCheckKind, number>
}

/**
 * Checks the whole tree for impossible dates, repeated relationships and missing basics.
 * Read-only (two selects, nothing is written); admins only.
 */
export async function checkTreeData(): Promise<
  DataCheckResult | { error: string }
> {
  const [{ t }, isAdmin] = await Promise.all([
    getServerTranslations(),
    getIsAdmin()
  ])
  if (!isAdmin) return { error: t('dataAccessDenied') }

  let persons: DataCheckPerson[]
  let relationships: DataCheckRelationship[]
  try {
    const gateway = await getGateway()
    ;[persons, relationships] = await Promise.all([
      personsRepository(gateway).list(DATA_CHECK_PERSON_COLUMNS),
      relationshipsRepository(gateway).list(RELATIONSHIP_FIELDS)
    ])
  } catch (err) {
    return { error: err instanceof Error ? err.message : String(err) }
  }

  const all = runDataChecks(persons, relationships)
  const counts = Object.fromEntries(
    DATA_CHECK_KINDS.map((kind) => [kind, 0])
  ) as Record<DataCheckKind, number>
  const findings = all.filter((f) => ++counts[f.kind] <= MAX_FINDINGS_PER_KIND)
  return { findings, counts }
}
