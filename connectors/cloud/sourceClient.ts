import { createClient } from '@supabase/supabase-js'

import type { Connector } from '../types'
import { readSchemaVersion } from './appAccess'
import { createCloudConnector } from './index'

// The app's side of a family's own site: one Supabase client per connected site, made at
// run time from what the site said about itself (`/api/app/connect`). The web version
// never loads this file: its client comes from the environment (`client.ts`).

/** What the app keeps about a connected site to reach its data. */
export interface CloudSourceConfig {
  /** The app's own id of the source. */
  id: string
  supabaseUrl: string
  publishableKey: string
}

export interface OpenedCloudSource {
  connector: Connector
  /** The token to send to the family's site as the signed-in account, if anyone is. */
  accessToken(): Promise<string | null>
  /** The newest migration of the database, as the signed-in account; `null` when unknown. */
  schemaVersion(): Promise<string | null>
  /** Signs out on this device and drops the client. */
  close(): Promise<void>
}

/** Where the session of one source is kept: each source has its own, so they never mix. */
export const sourceStorageKey = (id: string) => `giapha-session:${id}`

const opened = new Map<
  string,
  { made: string; source: OpenedCloudSource; stop(): void }
>()

/** The client of a source, one per run; a source whose address changed gets a new one. */
export function openCloudSource(config: CloudSourceConfig): OpenedCloudSource {
  const made = `${config.supabaseUrl}\n${config.publishableKey}`
  const known = opened.get(config.id)
  if (known?.made === made) return known.source
  // Both clients keep their session under the same key: the old one must not renew the new
  // session at the old address, which would send it there and then drop it.
  known?.stop()

  const client = createClient(config.supabaseUrl, config.publishableKey, {
    auth: {
      storageKey: sourceStorageKey(config.id),
      persistSession: true,
      autoRefreshToken: true,
      // The app never receives a sign-in through its own address.
      detectSessionInUrl: false
    }
  })
  const base = createCloudConnector(client, config.id)
  // Signing out in the app ends the session of this device only, not the member's
  // sessions on the website or on another device.
  const signOutHere = async () => {
    const { error } = await client.auth.signOut({ scope: 'local' })
    if (error) throw new Error(error.message)
  }
  const source: OpenedCloudSource = {
    connector: {
      ...base,
      accounts: base.accounts && { ...base.accounts, signOut: signOutHere }
    },
    async accessToken() {
      const { data } = await client.auth.getSession()
      return data.session?.access_token ?? null
    },
    schemaVersion: () => readSchemaVersion(client),
    async close() {
      opened.delete(config.id)
      await client.auth.signOut({ scope: 'local' }).catch(() => undefined)
      await client.auth.stopAutoRefresh().catch(() => undefined)
    }
  }
  const stop = () => void client.auth.stopAutoRefresh().catch(() => undefined)
  opened.set(config.id, { made, source, stop })
  return source
}
