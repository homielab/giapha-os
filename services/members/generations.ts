import {
  ConnectorError,
  type Connector,
  type GenerationUpdate
} from '@/connectors'
import { personsRepository, relationshipsRepository } from '@/repositories'
import {
  buildDescendantGenerationUpdates,
  collectDescendants
} from '@/utils/generationUpdates'
import { isUuid } from '@/utils/uuid'
import { PersonNotUpdatedError } from '@/utils/writeErrors'

// Concurrent requests per round in the fallback path.
const LEGACY_BATCH_SIZE = 10

export type ApplyGenerationUpdatesResult =
  | { ok: true; count: number; legacy: boolean }
  | { ok: false; error: string; legacy: boolean; failedIds: string[] }

/**
 * Saves the updates with the `updateGenerations` procedure, which runs in a
 * single transaction: on any error nothing is changed. Databases without the
 * procedure fall back to one update per member (`legacy: true`), where a
 * failure can leave part of the rows updated.
 */
export async function applyGenerationUpdates(
  connector: Pick<Connector, 'gateway' | 'procedures'>,
  updates: GenerationUpdate[]
): Promise<ApplyGenerationUpdatesResult> {
  if (updates.length === 0) return { ok: true, count: 0, legacy: false }

  try {
    const count = await connector.procedures.updateGenerations(updates)
    return { ok: true, count, legacy: false }
  } catch (err) {
    if (!(err instanceof ConnectorError) || err.code !== 'missing_procedure') {
      return {
        ok: false,
        error: (err as Error).message,
        legacy: false,
        failedIds: []
      }
    }
  }

  const persons = personsRepository(connector.gateway)
  const failedIds: string[] = []
  let firstError: string | null = null

  for (let i = 0; i < updates.length; i += LEGACY_BATCH_SIZE) {
    const batch = updates.slice(i, i + LEGACY_BATCH_SIZE)
    await Promise.all(
      batch.map(async ({ id, ...columns }) => {
        // A refused update changes no row and raises no error.
        const message = await persons.update(id, columns).then(
          (row) => (row ? null : new PersonNotUpdatedError().message),
          (err: Error) => err.message
        )
        if (message !== null) {
          console.error(`Error updating person ${id}:`, message)
          failedIds.push(id)
          firstError ??= message
        }
      })
    )
  }

  if (firstError !== null) {
    return { ok: false, error: firstError, legacy: true, failedIds }
  }
  return { ok: true, count: updates.length, legacy: true }
}

// A family tree is far shallower; anything beyond is a mistake.
const MAX_GENERATION_SHIFT = 100

export type ShiftGenerationsResult =
  | { status: 'ok'; legacy: boolean }
  | {
      status:
        | 'invalid_person'
        | 'invalid_delta'
        | 'relationships_unread'
        | 'generations_unread'
    }
  | { status: 'failed'; legacy: boolean; error: string }

/**
 * Moves everyone below a member by `delta` generations, after the member's own generation
 * changed. All of them or none (see `applyGenerationUpdates`; `legacy`: a database without
 * the procedure, where a failure may have moved some). Never rejects.
 */
export async function shiftDescendantGenerations(
  connector: Pick<Connector, 'gateway' | 'procedures'>,
  personId: string,
  delta: number
): Promise<ShiftGenerationsResult> {
  if (!isUuid(personId)) return { status: 'invalid_person' }
  if (delta === 0) return { status: 'ok', legacy: false }
  if (!Number.isInteger(delta) || Math.abs(delta) > MAX_GENERATION_SHIFT)
    return { status: 'invalid_delta' }

  let descendantIds: string[]
  try {
    descendantIds = collectDescendants(
      await relationshipsRepository(connector.gateway).listParentChild([
        'person_a',
        'person_b'
      ]),
      personId
    )
  } catch (err) {
    console.error('Error fetching relationships:', err)
    return { status: 'relationships_unread' }
  }
  if (descendantIds.length === 0) return { status: 'ok', legacy: false }

  let descendants: { id: string; generation: number | null }[]
  try {
    descendants = await personsRepository(connector.gateway).listByIds(
      descendantIds,
      ['id', 'generation']
    )
  } catch (err) {
    console.error('Error fetching persons:', err)
    return { status: 'generations_unread' }
  }

  const result = await applyGenerationUpdates(
    connector,
    buildDescendantGenerationUpdates(descendants, delta)
  )
  if (result.ok) return { status: 'ok', legacy: result.legacy }
  console.error('Error updating descendant generations:', result.error)
  return { status: 'failed', legacy: result.legacy, error: result.error }
}
