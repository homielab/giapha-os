import type { Gateway } from '@/connectors'
import {
  DUPLICATE_SCAN_PERSON_COLUMNS,
  groupPossibleDuplicates,
  type DuplicateGroup
} from '@/core/members/duplicatePeople'
import { RELATIONSHIP_FIELDS } from '@/core/members/personColumns'
import { personsRepository, relationshipsRepository } from '@/repositories'
import {
  DATA_CHECK_KINDS,
  DATA_CHECK_PERSON_COLUMNS,
  runDataChecks,
  type DataCheckFinding,
  type DataCheckKind
} from '@/utils/dataChecks'

/** Findings of one kind handed to the page; the rest are only counted. */
export const MAX_FINDINGS_PER_KIND = 200
/** Groups handed to the page; the rest are only counted. */
export const MAX_DUPLICATE_GROUPS = 200

export interface DataCheckResult {
  /** At most `MAX_FINDINGS_PER_KIND` of each kind. */
  findings: DataCheckFinding[]
  /** Every finding of each kind, shown or not. */
  counts: Record<DataCheckKind, number>
}

export interface DuplicateScanResult {
  groups: DuplicateGroup[]
  /** Groups found beyond `MAX_DUPLICATE_GROUPS`. */
  remaining: number
}

/**
 * Checks the whole tree for impossible dates, repeated relationships and missing basics.
 * Read-only (two lists, nothing is written); rejects when the tree cannot be read.
 */
export async function checkTreeData(
  gateway: Gateway
): Promise<DataCheckResult> {
  const [persons, relationships] = await Promise.all([
    personsRepository(gateway).list(DATA_CHECK_PERSON_COLUMNS),
    relationshipsRepository(gateway).list(RELATIONSHIP_FIELDS)
  ])
  const counts = Object.fromEntries(
    DATA_CHECK_KINDS.map((kind) => [kind, 0])
  ) as Record<DataCheckKind, number>
  const findings = runDataChecks(persons, relationships).filter(
    (finding) => ++counts[finding.kind] <= MAX_FINDINGS_PER_KIND
  )
  return { findings, counts }
}

/**
 * Scans the whole tree for members that may be the same person. Read-only (two lists,
 * nothing is written); rejects when the tree cannot be read.
 */
export async function scanPossibleDuplicates(
  gateway: Gateway
): Promise<DuplicateScanResult> {
  const [persons, relationships] = await Promise.all([
    personsRepository(gateway).list(DUPLICATE_SCAN_PERSON_COLUMNS),
    relationshipsRepository(gateway).list(RELATIONSHIP_FIELDS)
  ])
  const groups = groupPossibleDuplicates(persons, relationships)
  return {
    groups: groups.slice(0, MAX_DUPLICATE_GROUPS),
    remaining: Math.max(0, groups.length - MAX_DUPLICATE_GROUPS)
  }
}
