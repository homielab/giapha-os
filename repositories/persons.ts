import type { Gateway } from '@/connectors'
import type { PersonRow } from '@/core'

type Column = keyof PersonRow

/**
 * Queries on the members of the family. Every list takes the columns it needs and returns
 * rows of exactly those (`list(['id', 'full_name'])` → `{ id, full_name }[]`); without
 * columns it returns whole rows, including columns newer than this version of the app.
 */
export function personsRepository(gateway: Gateway) {
  return {
    /** Everyone, in a stable order (by id). */
    list<K extends Column = Column>(columns?: readonly K[]) {
      return gateway.select('persons', { columns })
    },

    /** Everyone, eldest first; members without a birth year come last. */
    listByBirthYear<K extends Column = Column>(columns?: readonly K[]) {
      return gateway.select('persons', {
        columns,
        orderBy: [{ column: 'birth_year', nulls: 'last' }]
      })
    }
  }
}

export type PersonsRepository = ReturnType<typeof personsRepository>
