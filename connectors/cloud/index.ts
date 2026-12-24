// connectors/cloud — the data source of the self-hosted web version: Supabase.
import type { SupabaseClient } from '@supabase/supabase-js'

import type { Connector } from '../types'
import { createCloudFiles } from './files'
import { createCloudGateway } from './gateway'
import { createCloudProcedures } from './procedures'
import { createCloudQueries } from './queries'

export {
  createCloudFiles,
  createCloudGateway,
  createCloudProcedures,
  createCloudQueries
}

/** Data, named queries, files and procedures on one Supabase client. */
export function createCloudConnector(client: SupabaseClient): Connector {
  return {
    gateway: createCloudGateway(client),
    queries: createCloudQueries(client),
    files: createCloudFiles(client),
    procedures: createCloudProcedures(client),
    capabilities: { accounts: true }
  }
}
