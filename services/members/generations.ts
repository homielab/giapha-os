import {
  ConnectorError,
  type Connector,
  type GenerationUpdate
} from '@/connectors'
import { personsRepository } from '@/repositories'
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
