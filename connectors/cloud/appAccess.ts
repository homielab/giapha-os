import type { SupabaseClient } from '@supabase/supabase-js'

// What the routes the app calls from outside the site need (`/api/app/connect`,
// `/api/account/pending`). The app has no cookie of this site: it signs in to Supabase
// itself and sends its access token.

/** Any site may read the answer; no cookie is sent or used with `*`. */
export const APP_CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'authorization, content-type',
  'Access-Control-Max-Age': '86400'
} as const

/** The token of `Authorization: Bearer <token>`, if the request carries one. */
export function bearerToken(request: Request): string | null {
  const match = /^Bearer\s+(\S+)$/i.exec(
    request.headers.get('authorization') ?? ''
  )
  return match ? match[1] : null
}

/** The newest migration of the database, read as the public role; `null` when it cannot be read. */
export async function readSchemaVersion(
  client: SupabaseClient | null
): Promise<string | null> {
  if (!client) return null
  try {
    const { data, error } = await client.rpc('schema_version')
    if (error) return null
    return typeof data === 'string' && data ? data : null
  } catch {
    return null
  }
}

export interface TokenAccount {
  user: { id: string; email?: string | null }
  profile: { role: string; is_active: boolean } | null
}

/**
 * The account an access token belongs to. The auth server checks the token, so a forged
 * or expired one is nobody; the profile is read as that account. `client` must carry the
 * same token (`publicClient(token)`).
 */
export async function accountOfToken(
  token: string,
  client: SupabaseClient | null
): Promise<TokenAccount | null> {
  if (!client) return null
  const { data, error } = await client.auth.getUser(token)
  const user = data?.user
  if (error || !user) return null
  const { data: profile } = await client
    .from('profiles')
    .select('role, is_active')
    .eq('id', user.id)
    .maybeSingle()
  return {
    user: { id: user.id, email: user.email ?? null },
    profile: (profile as TokenAccount['profile']) ?? null
  }
}
