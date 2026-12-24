import type { SupabaseClient } from '@supabase/supabase-js'

import { ConnectorError } from '../errors'
import type { MergeSummary, Procedures, RestoreCounts } from '../types'
import { toConnectorError } from './errors'

// PostgREST answers PGRST202 and Postgres 42883 when the function's migration was not run.
const MISSING = new Set(['PGRST202', '42883'])

/** The plpgsql functions of docs/schema.sql, called as the signed-in user. */
export function createCloudProcedures(client: SupabaseClient): Procedures {
  async function call<T>(name: string, args: Record<string, unknown>) {
    const { data, error } = await client.rpc(name, args)
    if (!error) return data as T
    if (error.code && MISSING.has(error.code)) {
      throw new ConnectorError('missing_procedure', error.message, {
        cause: error
      })
    }
    throw toConnectorError(error)
  }

  return {
    async updateGenerations(updates) {
      const count = await call<unknown>('update_generations', { updates })
      return typeof count === 'number' ? count : updates.length
    },
    // restore_backup knows the tree only: the halls and settings stay with the caller.
    async restoreBackup(payload) {
      return {
        counts: await call<RestoreCounts>('restore_backup', { payload }),
        extrasRestored: false
      }
    },
    appendImport: (payload) =>
      call<RestoreCounts>('append_import', { payload }),
    mergePersons: (keepId, dropId) =>
      call<MergeSummary>('merge_persons', { keep_id: keepId, drop_id: dropId })
  }
}
