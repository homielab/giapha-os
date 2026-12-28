import type { Gateway } from '@/connectors'
import {
  findLunarMismatches,
  type LunarRecomputeRow
} from '@/core/lunar/lunarRecompute'
import { personsRepository } from '@/repositories'

const COLUMNS = [
  'id',
  'full_name',
  'death_year',
  'death_month',
  'death_day',
  'death_lunar_year',
  'death_lunar_month',
  'death_lunar_day'
] as const

// Row updates sent at the same time.
const UPDATE_CONCURRENCY = 20

/**
 * The members whose saved lunar death date differs from the one computed from
 * their solar death date. Reads only.
 */
export async function listLunarMismatches(
  gateway: Gateway
): Promise<LunarRecomputeRow[]> {
  return findLunarMismatches(
    await personsRepository(gateway).listWithBothDeathDates(COLUMNS)
  )
}

/**
 * Replaces the lunar death date of the given members with the recomputed one.
 *
 * The new value is computed again from the current row, and each update only
 * matches while the solar and lunar dates are still the ones it was computed
 * from, so a member edited in the meantime is skipped instead of overwritten.
 * Rows are updated one by one; every row update is atomic and running it
 * again picks up any row that failed. A failed load rejects.
 */
export async function applyLunarRecompute(
  gateway: Gateway,
  ids: readonly string[]
): Promise<{ updated: number; failed: number }> {
  const persons = personsRepository(gateway)
  const rows = findLunarMismatches(await persons.listByIds(ids, COLUMNS))
  let updated = 0
  let failed = 0

  for (let i = 0; i < rows.length; i += UPDATE_CONCURRENCY) {
    const results = await Promise.allSettled(
      rows.slice(i, i + UPDATE_CONCURRENCY).map((row) =>
        persons.update(
          row.id,
          {
            death_lunar_year: row.recomputed.year,
            death_lunar_month: row.recomputed.month,
            death_lunar_day: row.recomputed.day
          },
          {
            expected: {
              death_year: row.solar.year,
              death_month: row.solar.month,
              death_day: row.solar.day,
              death_lunar_year: row.stored.year,
              death_lunar_month: row.stored.month,
              death_lunar_day: row.stored.day
            }
          }
        )
      )
    )
    for (const result of results) {
      if (result.status === 'rejected') failed++
      else if (result.value) updated++
    }
  }

  return { updated, failed }
}
