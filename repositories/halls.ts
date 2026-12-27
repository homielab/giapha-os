import { eq, gte, notIn, notNull, type Gateway } from '@/connectors'
import type { NewRow, Row } from '@/core'

export type HallRow = Row<'ancestral_halls'>
export type OfferingRow = Row<'hall_incense_offerings'>

const OFFERING_COLUMNS = [
  'id',
  'user_id',
  'offered_by',
  'occasion',
  'lit_at'
] as const
export type OfferingSummary = Pick<
  OfferingRow,
  (typeof OFFERING_COLUMNS)[number]
>

/** Ancestral halls, the incense offered there and the prayers that go with it. */
export function hallsRepository(gateway: Gateway) {
  return {
    /** Every hall, in the order the family gave them. */
    list(): Promise<HallRow[]> {
      return gateway.select('ancestral_halls', {
        orderBy: [{ column: 'sort_order' }, { column: 'created_at' }]
      })
    },

    async get(id: string): Promise<HallRow | null> {
      const rows = await gateway.select('ancestral_halls', {
        where: [eq('id', id)],
        limit: 1
      })
      return rows[0] ?? null
    },

    /** The new hall's id, or `null` when nothing was stored. */
    async create(row: NewRow<'ancestral_halls'>) {
      const rows = await gateway.insert('ancestral_halls', [row])
      return rows[0]?.id ?? null
    },

    /** `false`: no such hall, or the user may not change it. */
    async update(id: string, changes: Partial<HallRow>) {
      const rows = await gateway.update('ancestral_halls', changes, [
        eq('id', id)
      ])
      return rows.length > 0
    },

    /**
     * Deletes the hall; the database takes its offerings and their prayers with it and
     * unmarks its photos. `false`: no such hall, or the user may not delete it.
     */
    async remove(id: string) {
      const rows = await gateway.remove('ancestral_halls', [eq('id', id)])
      return rows.length > 0
    },

    /**
     * Makes the halls exactly these: each is added or overwritten by id (a hall that keeps
     * its id keeps its offerings), every other hall is deleted. Not one transaction: when a
     * hall was not written, nothing is deleted and the answer is `false`.
     */
    async replaceAll(
      rows: readonly (NewRow<'ancestral_halls'> & { id: string })[]
    ) {
      if (rows.length > 0) {
        const written = await gateway.upsert('ancestral_halls', rows, {
          onConflict: ['id']
        })
        if (written.length !== rows.length) return false
      }
      await gateway.remove('ancestral_halls', [
        rows.length > 0
          ? notIn(
              'id',
              rows.map((row) => row.id)
            )
          : notNull('id')
      ])
      return true
    },

    /** The newest offerings of a hall. */
    listOfferings(hallId: string, limit: number): Promise<OfferingSummary[]> {
      return gateway.select('hall_incense_offerings', {
        columns: OFFERING_COLUMNS,
        where: [eq('hall_id', hallId)],
        orderBy: [{ column: 'lit_at', descending: true }],
        limit
      })
    },

    /** A user's newest offering at a hall, lit at or after `since` when given. */
    async latestOffering(
      hallId: string,
      userId: string,
      since?: string
    ): Promise<OfferingSummary | null> {
      const rows = await gateway.select('hall_incense_offerings', {
        columns: OFFERING_COLUMNS,
        where: [
          eq('hall_id', hallId),
          eq('user_id', userId),
          ...(since ? [gte('lit_at', since)] : [])
        ],
        orderBy: [{ column: 'lit_at', descending: true }],
        limit: 1
      })
      return rows[0] ?? null
    },

    /** Records an offering; the database sets its time. `null`: nothing was stored. */
    async createOffering(
      row: Pick<OfferingRow, 'hall_id' | 'user_id' | 'offered_by' | 'occasion'>
    ): Promise<OfferingSummary | null> {
      const rows = await gateway.insert('hall_incense_offerings', [row], {
        returning: OFFERING_COLUMNS
      })
      return rows[0] ?? null
    },

    async createPrayer(row: NewRow<'hall_incense_prayers'>) {
      await gateway.insert('hall_incense_prayers', [row])
    },

    /** The prayers the user may read (their own), newest offerings not guaranteed first. */
    listPrayers(limit: number) {
      return gateway.select('hall_incense_prayers', {
        columns: ['offering_id', 'prayer'],
        limit
      })
    }
  }
}

export type HallsRepository = ReturnType<typeof hallsRepository>
