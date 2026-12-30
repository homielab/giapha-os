import { ConnectorError, type Gateway } from '@/connectors'
import { relationshipsRepository } from '@/repositories'
import { vnToday } from '@/utils/dateHelpers'

import { parseBirthYear } from './bulkChildren'

export type SaveDivorceResult =
  | 'saved'
  /** The year is not a whole number from 1 up, or is after this year; nothing was written. */
  | 'invalidYear'
  | 'futureYear'
  /** The database is not upgraded yet and cannot hold a divorce. */
  | 'upgrade'
  /** No row changed: the marriage is gone or the user may not edit it. */
  | 'refused'

/**
 * Records that a marriage ended in divorce, with its year when it is known (`year` as
 * typed, may be empty), or takes the divorce back. Other failures reject.
 */
export async function saveDivorce(
  gateway: Gateway,
  marriageId: string,
  { divorced, year }: { divorced: boolean; year: string }
): Promise<SaveDivorceResult> {
  const divorceYear = divorced ? parseBirthYear(year) : null
  if (divorceYear !== null) {
    if (!(divorceYear >= 1)) return 'invalidYear'
    if (divorceYear > vnToday().getFullYear()) return 'futureYear'
  }
  try {
    const saved = await relationshipsRepository(gateway).setDivorce(
      marriageId,
      { divorced, divorce_year: divorceYear }
    )
    return saved ? 'saved' : 'refused'
  } catch (error) {
    if (error instanceof ConnectorError && error.code === 'missing_column')
      return 'upgrade'
    throw error
  }
}
