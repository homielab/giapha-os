import { eq, gte, isIn, notIn, notNull, type Gateway } from '@/connectors'
import type { NewRow, Row } from '@/core'

export type HallRow = Row<'ancestral_halls'>
export type OfferingRow = Row<'hall_incense_offerings'>
export type MeritEntryRow = Row<'hall_merit_entries'>
export type MeritPrivateRow = Row<'hall_merit_private'>

// Rows per write and ids per filter: a filter travels in the address of the request, which
// a data source refuses when it gets long.
export const WRITE_CHUNK = 500
const ID_CHUNK = 100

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

    /** The prayers said with these offerings that the user may read (their own). */
    async listPrayersOf(offeringIds: readonly string[]) {
      const rows: Pick<
        Row<'hall_incense_prayers'>,
        'offering_id' | 'prayer'
      >[] = []
      for (let i = 0; i < offeringIds.length; i += ID_CHUNK) {
        rows.push(
          ...(await gateway.select('hall_incense_prayers', {
            columns: ['offering_id', 'prayer'],
            where: [isIn('offering_id', offeringIds.slice(i, i + ID_CHUNK))]
          }))
        )
      }
      return rows
    },

    /** The merit book of a hall, or of every hall. */
    listMeritEntries(hallId?: string): Promise<MeritEntryRow[]> {
      return gateway.select('hall_merit_entries', {
        ...(hallId && { where: [eq('hall_id', hallId)] }),
        orderBy: [
          { column: 'contributed_on', descending: true },
          { column: 'created_at', descending: true }
        ]
      })
    },

    /**
     * Who gave the anonymous contributions, as far as the user may read it: the data
     * source answers administrators only.
     */
    listMeritPrivate(): Promise<MeritPrivateRow[]> {
      return gateway.select('hall_merit_private', {})
    },

    /** The new entry's id, or `null` when nothing was stored. */
    async createMeritEntry(row: NewRow<'hall_merit_entries'>) {
      const rows = await gateway.insert('hall_merit_entries', [row])
      return rows[0]?.id ?? null
    },

    /** `false`: no such entry, or the user may not change it. */
    async updateMeritEntry(id: string, changes: Partial<MeritEntryRow>) {
      const rows = await gateway.update('hall_merit_entries', changes, [
        eq('id', id)
      ])
      return rows.length > 0
    },

    /** `false`: no such entry, or the user may not delete it. */
    async removeMeritEntry(id: string) {
      const rows = await gateway.remove('hall_merit_entries', [eq('id', id)])
      return rows.length > 0
    },

    /** Stores who gave an anonymous entry. `false`: nothing was written. */
    async setMeritPrivate(row: MeritPrivateRow) {
      const rows = await gateway.upsert('hall_merit_private', [row], {
        onConflict: ['entry_id']
      })
      return rows.length > 0
    },

    async removeMeritPrivate(entryId: string) {
      await gateway.remove('hall_merit_private', [eq('entry_id', entryId)])
    },

    /**
     * Makes the merit book of every hall exactly these entries, with who gave the
     * anonymous ones. Not one transaction: when an entry was not written, nothing is
     * deleted and the answer is `false`. Written and deleted in chunks, so a book of any
     * size is restored.
     */
    async replaceAllMerit(
      entries: readonly (NewRow<'hall_merit_entries'> & { id: string })[],
      hidden: readonly MeritPrivateRow[]
    ) {
      for (let i = 0; i < entries.length; i += WRITE_CHUNK) {
        const chunk = entries.slice(i, i + WRITE_CHUNK)
        const written = await gateway.upsert('hall_merit_entries', chunk, {
          onConflict: ['id']
        })
        if (written.length !== chunk.length) return false
      }
      const kept = new Set(entries.map((row) => row.id))
      const stored = await gateway.select('hall_merit_entries', {
        columns: ['id']
      })
      const surplus = stored.map((row) => row.id).filter((id) => !kept.has(id))
      for (let i = 0; i < surplus.length; i += ID_CHUNK) {
        await gateway.remove('hall_merit_entries', [
          isIn('id', surplus.slice(i, i + ID_CHUNK))
        ])
      }
      // A name kept apart from an entry that is no longer anonymous must go.
      await gateway.remove('hall_merit_private', [notNull('entry_id')])
      for (let i = 0; i < hidden.length; i += WRITE_CHUNK) {
        const chunk = hidden.slice(i, i + WRITE_CHUNK)
        const written = await gateway.insert('hall_merit_private', chunk)
        if (written.length !== chunk.length) return false
      }
      return true
    }
  }
}

export type HallsRepository = ReturnType<typeof hallsRepository>
