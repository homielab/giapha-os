import { getAdminSupabase } from './admin'
import { isMissingDatabaseFunction } from './missingFunction'

// The approval link of the email to the administrators is opened without signing in, so
// these run with the service key. Each rejects with the database's error.

export interface ApprovalRequest {
  id: string
  user_id: string
  email: string
  expires_at: string
  used_at: string | null
}

/** What public.approve_user_request (migration 20261031180000) answers. */
export interface ApprovalResult {
  status?:
    'approved' | 'processed' | 'revoked' | 'expired' | 'invalid' | 'not_found'
  email?: string | null
}

/** The request an approval link stands for, by the hash of its token. */
export async function findApprovalRequest(
  tokenHash: string
): Promise<ApprovalRequest | null> {
  const { data, error } = await getAdminSupabase()
    .from('user_approval_requests')
    .select('id, user_id, email, expires_at, used_at')
    .eq('token_hash', tokenHash)
    .maybeSingle()
  if (error) throw error
  return data
}

/** True when the account exists and is not active. */
export async function isAccountInactive(userId: string): Promise<boolean> {
  const { data: profile, error } = await getAdminSupabase()
    .from('profiles')
    .select('is_active')
    .eq('id', userId)
    .maybeSingle()
  if (error) throw error
  return Boolean(profile && !profile.is_active)
}

/**
 * Checks the request and the account and activates it, in one database transaction.
 * `null`: the database is older than the app (the function's migration was not run).
 */
export async function approveRequest(
  tokenHash: string
): Promise<ApprovalResult | null> {
  const { data, error } = await getAdminSupabase().rpc('approve_user_request', {
    p_token_hash: tokenHash
  })
  if (isMissingDatabaseFunction(error)) return null
  if (error) throw error
  return (data ?? {}) as ApprovalResult
}
