// connectors/cloud — the data source of the self-hosted web version: Supabase.
import type { SupabaseClient } from '@supabase/supabase-js'

import { withSamplePhotos } from '../sampleFiles'
import type { Connector } from '../types'
import { createCloudAccounts } from './accounts'
import { createCloudFiles } from './files'
import { createCloudGateway } from './gateway'
import { createCloudProcedures } from './procedures'
import { createCloudQueries } from './queries'
import { createCloudSession } from './session'

export {
  createCloudAccounts,
  createCloudFiles,
  createCloudGateway,
  createCloudProcedures,
  createCloudQueries,
  createCloudSession
}

/**
 * Data, named queries, files, procedures, the session and accounts on one Supabase client.
 * `scope` names the Supabase project where one process talks to several (the app).
 */
export function createCloudConnector(
  client: SupabaseClient,
  scope = ''
): Connector {
  return {
    gateway: createCloudGateway(client),
    queries: createCloudQueries(client),
    files: withSamplePhotos(createCloudFiles(client, Date.now, scope)),
    procedures: createCloudProcedures(client),
    session: createCloudSession(client),
    accounts: createCloudAccounts(client),
    capabilities: { accounts: true }
  }
}
