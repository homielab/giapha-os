import { eq, notNull, type Gateway } from '@/connectors'
import type { NewRow, Row } from '@/core'

export type CustomEventRow = Row<'custom_events'>

/** The events a family adds itself (ceremonies, gatherings). */
export function customEventsRepository(gateway: Gateway) {
  return {
    /** Every event with every column the database has, in a stable order (by id). */
    list(): Promise<CustomEventRow[]> {
      return gateway.select('custom_events')
    },

    /** Every event with every column the database has, earliest first. */
    listByDate(): Promise<CustomEventRow[]> {
      return gateway.select('custom_events', {
        orderBy: [{ column: 'event_date' }]
      })
    },

    /** Adds the events, all or none. */
    async createMany(rows: readonly NewRow<'custom_events'>[]) {
      await gateway.insert('custom_events', rows)
    },

    /** Deletes every event. */
    async removeAll() {
      await gateway.remove('custom_events', [notNull('id')])
    },

    async create(row: NewRow<'custom_events'>) {
      await gateway.insert('custom_events', [row])
    },

    /** `false`: no such event, or the user may not change it. */
    async update(id: string, changes: Partial<CustomEventRow>) {
      const rows = await gateway.update('custom_events', changes, [
        eq('id', id)
      ])
      return rows.length > 0
    },

    /** `false`: no such event, or the user may not delete it. */
    async remove(id: string) {
      return (await gateway.remove('custom_events', [eq('id', id)])).length > 0
    }
  }
}

export type CustomEventsRepository = ReturnType<typeof customEventsRepository>
