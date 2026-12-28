import type { SupabaseClient } from '@supabase/supabase-js'

import type { Profile } from '@/core/types'

import type { Session } from '../types'

/** The signed-in user of one Supabase client and their row in `profiles`. */
export function createCloudSession(client: SupabaseClient): Session {
  return {
    async current() {
      // getUser asks the auth server, so a forged cookie is never trusted.
      const {
        data: { user }
      } = await client.auth.getUser()
      if (!user) return null
      const { data: profile, error } = await client
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .maybeSingle()
      if (error) {
        console.error(`Cannot load profile for user ${user.id}:`, error.message)
      }
      return {
        user: { id: user.id, email: user.email ?? null },
        profile: (profile as Profile | null) ?? null
      }
    }
  }
}
