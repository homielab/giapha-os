import {
  all,
  eq,
  escapeLike,
  isIn,
  isNull,
  like,
  neq,
  notNull,
  or,
  type Gateway,
  type Where
} from '@/connectors'
import type { NewRow, PersonRow } from '@/core'

type Column = keyof PersonRow

// Ids per `in` filter: short enough for a request URL on Supabase.
const ID_CHUNK = 200

/** The filters that hold only while the row still has these values. */
function unchanged(expected: Partial<PersonRow>): Where<'persons'> {
  return (Object.keys(expected) as Column[]).map((column) => {
    const value = expected[column]
    return value == null ? isNull(column) : eq(column, value)
  })
}

/**
 * Queries on the members of the family. Every read takes the columns it needs and returns
 * rows of exactly those (`list(['id', 'full_name'])` → `{ id, full_name }[]`); without
 * columns it returns whole rows, including columns newer than this version of the app.
 * Writes return the rows they changed: none means the member is gone, a condition no longer
 * holds, or the user may not change it.
 */
export function personsRepository(gateway: Gateway) {
  return {
    /** Everyone, in a stable order (by id). */
    list<K extends Column = Column>(columns?: readonly K[]) {
      return gateway.select('persons', { columns })
    },

    /** Everyone, in the order they were added. */
    listByCreation<K extends Column = Column>(columns?: readonly K[]) {
      return gateway.select('persons', {
        columns,
        orderBy: [{ column: 'created_at' }]
      })
    },

    /** Everyone, eldest first; members without a birth year come last. */
    listByBirthYear<K extends Column = Column>(columns?: readonly K[]) {
      return gateway.select('persons', {
        columns,
        orderBy: [{ column: 'birth_year', nulls: 'last' }]
      })
    },

    /**
     * Everyone by name, optionally without one member. Names come in the database's own
     * order of text, which differs between data sources: sort in code where it matters.
     */
    listByName<K extends Column = Column>(
      columns?: readonly K[],
      exceptId?: string
    ) {
      return gateway.select('persons', {
        columns,
        where: exceptId ? [neq('id', exceptId)] : undefined,
        orderBy: [{ column: 'full_name' }]
      })
    },

    /** The members added last, newest first, optionally without one member. */
    listNewest<K extends Column = Column>(
      limit: number,
      columns?: readonly K[],
      exceptId?: string
    ) {
      return gateway.select('persons', {
        columns,
        where: exceptId ? [neq('id', exceptId)] : undefined,
        orderBy: [{ column: 'created_at', descending: true }],
        limit
      })
    },

    /** One member, or `null` when there is none the user can read. */
    async get<K extends Column = Column>(id: string, columns?: readonly K[]) {
      const rows = await gateway.select('persons', {
        columns,
        where: [eq('id', id)],
        limit: 1
      })
      return rows[0] ?? null
    },

    /** The members with these ids, however many ids there are. */
    async listByIds<K extends Column = Column>(
      ids: readonly string[],
      columns?: readonly K[]
    ) {
      const rows: Pick<PersonRow, K>[] = []
      for (let i = 0; i < ids.length; i += ID_CHUNK) {
        rows.push(
          ...(await gateway.select('persons', {
            columns,
            where: [isIn('id', ids.slice(i, i + ID_CHUNK))]
          }))
        )
      }
      return rows
    },

    /** The members born in that year; `null`: those without a birth year. */
    listBornIn<K extends Column = Column>(
      year: number | null,
      columns?: readonly K[]
    ) {
      return gateway.select('persons', {
        columns,
        where: [year == null ? isNull('birth_year') : eq('birth_year', year)]
      })
    },

    /** The members with a full solar and a full lunar date of death. */
    listWithBothDeathDates<K extends Column = Column>(columns?: readonly K[]) {
      return gateway.select('persons', {
        columns,
        where: [
          notNull('death_year'),
          notNull('death_month'),
          notNull('death_day'),
          notNull('death_lunar_year'),
          notNull('death_lunar_month'),
          notNull('death_lunar_day')
        ]
      })
    },

    /**
     * The members who can produce an event: a solar birth day and month, or a death day and
     * month, lunar or solar (the lunar date is derived from the solar one).
     */
    listWithEventDates<K extends Column = Column>(columns?: readonly K[]) {
      return gateway.select('persons', {
        columns,
        where: [
          or(
            all(notNull('birth_month'), notNull('birth_day')),
            all(notNull('death_lunar_month'), notNull('death_lunar_day')),
            all(notNull('death_month'), notNull('death_day'))
          )
        ]
      })
    },

    /** Adds a member; `null` when the database stored it without giving it back. */
    async create<K extends Column = 'id'>(
      row: NewRow<'persons'>,
      returning?: readonly K[]
    ) {
      const rows = await gateway.insert('persons', [row], {
        returning: returning ?? (['id'] as unknown as readonly K[])
      })
      return rows[0] ?? null
    },

    /**
     * Changes one member, only while the row still has the `expected` values (an empty value
     * is expected as empty). Returns the changed row, or `null` when nothing was changed.
     */
    async update<K extends Column = 'id'>(
      id: string,
      changes: Partial<PersonRow>,
      options: { expected?: Partial<PersonRow>; returning?: readonly K[] } = {}
    ) {
      const rows = await gateway.update(
        'persons',
        changes,
        [eq('id', id), ...unchanged(options.expected ?? {})],
        { returning: options.returning ?? (['id'] as unknown as readonly K[]) }
      )
      return rows[0] ?? null
    },

    /**
     * Whether a member still points at the stored avatar. `avatar_url` holds the path or an
     * old full URL ending in it, so the path is searched for literally: `_` and `%` in a
     * file name match only themselves.
     */
    async isAvatarUsed(path: string) {
      const rows = await gateway.select('persons', {
        columns: ['id'],
        where: [like('avatar_url', `%${escapeLike(path)}%`)],
        limit: 1
      })
      return rows.length > 0
    },

    /** Adds the members, all or none. */
    async createMany(rows: readonly NewRow<'persons'>[]) {
      await gateway.insert('persons', rows)
    },

    /** Deletes every member. */
    async removeAll() {
      await gateway.remove('persons', [notNull('id')])
    },

    /** Deletes one member; false when no row was deleted. */
    async remove(id: string) {
      const rows = await gateway.remove('persons', [eq('id', id)])
      return rows.length > 0
    }
  }
}

export type PersonsRepository = ReturnType<typeof personsRepository>
