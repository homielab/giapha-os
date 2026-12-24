import { eq, type Gateway } from '@/connectors'
import type { NewRow, Row } from '@/core'

export type PrivateDetailsRow = Row<'person_details_private'>

/** The contact details of a member that only admins may read and write. */
export function privateDetailsRepository(gateway: Gateway) {
  return {
    /**
     * A member's details, or `null` when none are stored. A failed read rejects, so callers
     * never mistake "could not read" for "nothing stored" (saving a form built from that
     * would delete the row).
     */
    async get(personId: string): Promise<PrivateDetailsRow | null> {
      const rows = await gateway.select('person_details_private', {
        where: [eq('person_id', personId)],
        limit: 1
      })
      return rows[0] ?? null
    },

    /** Stores the details, replacing the ones the member already has. */
    async save(row: NewRow<'person_details_private'>) {
      await gateway.upsert('person_details_private', [row], {
        onConflict: ['person_id']
      })
    },

    async remove(personId: string) {
      await gateway.remove('person_details_private', [
        eq('person_id', personId)
      ])
    }
  }
}

export type PrivateDetailsRepository = ReturnType<
  typeof privateDetailsRepository
>
