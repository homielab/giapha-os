import { createClient, type SupabaseClient } from '@supabase/supabase-js'

import { supabasePublishableKey, supabaseUrl } from './env'

/**
 * A Supabase client of the server that reads no cookie and keeps no session: the public
 * role, or the account of `accessToken` when one is given (the app sends its own).
 * `null` when Supabase is not configured.
 */
export function publicClient(accessToken?: string): SupabaseClient | null {
  const url = supabaseUrl()
  const key = supabasePublishableKey()
  if (!url || !key) return null
  return createClient(url, key, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false
    },
    ...(accessToken
      ? { global: { headers: { Authorization: `Bearer ${accessToken}` } } }
      : {})
  })
}
