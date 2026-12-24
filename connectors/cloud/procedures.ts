import type { SupabaseClient } from '@supabase/supabase-js'

import { ConnectorError } from '../errors'
import type { Procedures } from '../types'
import { toConnectorError } from './errors'

// PostgREST answers PGRST202 and Postgres 42883 when the function's migration was not run.
const MISSING = new Set(['PGRST202', '42883'])

/** The plpgsql functions of docs/schema.sql, called as the signed-in user. */
export function createCloudProcedures(client: SupabaseClient): Procedures {
  return {
    async updateGenerations(updates) {
      const { data, error } = await client.rpc('update_generations', {
        updates
      })
      if (!error) return typeof data === 'number' ? data : updates.length
      if (error.code && MISSING.has(error.code)) {
        throw new ConnectorError('missing_procedure', error.message, {
          cause: error
        })
      }
      throw toConnectorError(error)
    }
  }
}
