import { cookies } from 'next/headers'

import { createClient } from './server'

/**
 * Ends a sign-in that came back with a code (the link of the confirmation email, or a
 * provider's sign-in): stores the session in the cookies. `null` when the code is refused;
 * otherwise the user (`null` when there is none with an email) and what decides whether the
 * account still waits for approval.
 */
export async function signInWithCode(code: string) {
  const supabase = createClient(await cookies())
  const { error } = await supabase.auth.exchangeCodeForSession(code)
  if (error) return null

  const {
    data: { user }
  } = await supabase.auth.getUser()
  if (!user?.email) return { user: null, profile: null }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role, is_active')
    .eq('id', user.id)
    .maybeSingle()
  return {
    user: { id: user.id, email: user.email },
    profile: profile as { role: string; is_active: boolean } | null
  }
}
