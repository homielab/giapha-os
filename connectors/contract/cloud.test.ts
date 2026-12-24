import { createClient } from '@supabase/supabase-js'
import { describe, test } from 'bun:test'

import { createCloudGateway } from '../cloud/gateway'
import { describeGatewayContract } from './scenarios'

// Runs the contract on a real database, before a release (docs/architecture.md). It needs a
// Supabase project made for tests and a key that may write every row (the service role):
//
//   CONTRACT_SUPABASE_URL=https://<project>.supabase.co CONTRACT_SUPABASE_KEY=<key> \
//     bun test connectors/contract/cloud.test.ts
//
// CONTRACT_POSTGREST=1 when the URL is a bare PostgREST server (no `/rest/v1` in its path).
const url = process.env.CONTRACT_SUPABASE_URL
const key = process.env.CONTRACT_SUPABASE_KEY

if (url && key) {
  describeGatewayContract('cloud (Supabase)', async () => {
    const bare = process.env.CONTRACT_POSTGREST === '1'
    const rest = (input: Parameters<typeof fetch>[0], init?: RequestInit) =>
      fetch(String(input).replace('/rest/v1', ''), init)
    const client = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: bare ? { fetch: rest as typeof fetch } : undefined
    })
    return { gateway: createCloudGateway(client) }
  })
} else {
  describe('gateway contract: cloud (Supabase)', () => {
    test.skip('needs CONTRACT_SUPABASE_URL and CONTRACT_SUPABASE_KEY', () => {})
  })
}
