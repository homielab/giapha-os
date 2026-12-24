import { eq, type Gateway } from '@/connectors'
import type { Row } from '@/core'

export type FamilySettingsRow = Row<'family_settings'>

// The one row every family has.
const ID = 1

/** The family's own texts and choices: one row for the whole family. */
export function familySettingsRepository(gateway: Gateway) {
  return {
    /** `null`: the row is not there or the user may not read it. */
    async get(): Promise<Pick<
      FamilySettingsRow,
      'introduction' | 'kinship_terms'
    > | null> {
      const rows = await gateway.select('family_settings', {
        columns: ['introduction', 'kinship_terms'],
        where: [eq('id', ID)],
        limit: 1
      })
      return rows[0] ?? null
    },

    /** `false`: nothing was changed (the user may not, or the row is missing). */
    async update(
      changes: Partial<
        Pick<FamilySettingsRow, 'introduction' | 'kinship_terms'>
      >
    ) {
      const rows = await gateway.update('family_settings', changes, [
        eq('id', ID)
      ])
      return rows.length > 0
    }
  }
}

export type FamilySettingsRepository = ReturnType<
  typeof familySettingsRepository
>
