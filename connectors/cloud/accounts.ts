import type { SupabaseClient } from '@supabase/supabase-js'

import type { AdminUserData } from '@/core/types'
import { isUsernameAccount, toAccountEmail } from '@/utils/username'

import type { AccountFailure, Accounts } from '../types'
import { toConnectorError } from './errors'

function failure(
  error: { code?: string; message: string } | null
): AccountFailure | null {
  return error ? { code: error.code, message: error.message } : null
}

/**
 * Supabase Auth for signing in, and the user management functions of docs/schema.sql
 * (each checks `is_admin()` itself), called as the signed-in user.
 */
export function createCloudAccounts(client: SupabaseClient): Accounts {
  async function call<T>(name: string, args?: Record<string, unknown>) {
    const { data, error } = await client.rpc(name, args)
    if (error) throw toConnectorError(error)
    return data as T
  }

  return {
    // `email` is what was typed in a sign-in form: a username or an e-mail.
    async signIn(email, password) {
      const { data, error } = await client.auth.signInWithPassword({
        email: toAccountEmail(email),
        password
      })
      return {
        signedIn: !error && Boolean(data?.session),
        error: failure(error)
      }
    },
    async signUp(email, password, confirmUrl) {
      // Usernames are the administrator's to give: nobody signs up as one.
      if (isUsernameAccount(email.trim())) {
        return {
          signedIn: false,
          error: {
            code: 'email_address_invalid',
            message: 'Email address is invalid'
          }
        }
      }
      const { data, error } = await client.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: confirmUrl }
      })
      return {
        signedIn: !error && Boolean(data?.session),
        error: failure(error)
      }
    },
    async signInWith(provider, redirectTo) {
      const { error } = await client.auth.signInWithOAuth({
        provider,
        options: { redirectTo }
      })
      return { error: failure(error) }
    },
    async signOut() {
      // signOut reports failure in `error` instead of throwing.
      const { error } = await client.auth.signOut()
      if (error) throw toConnectorError(error)
    },

    async list() {
      return (await call<AdminUserData[] | null>('get_admin_users')) ?? []
    },
    async create({ email, password, role, active }) {
      await call('admin_create_user', {
        new_email: email,
        new_password: password,
        new_role: role,
        new_active: active
      })
    },
    async setRole(userId, role) {
      await call('set_user_role', { target_user_id: userId, new_role: role })
    },
    async setActive(userId, active) {
      await call('set_user_active_status', {
        target_user_id: userId,
        new_status: active
      })
    },
    async remove(userId) {
      await call('delete_user', { target_user_id: userId })
    },

    async guest() {
      const { data, error } = await client.rpc('get_guest_account')
      // PGRST202 = no such function: a database from before the guest account.
      if (error?.code === 'PGRST202') return null
      if (error) throw toConnectorError(error)
      return {
        enabled: (data as { enabled?: boolean } | null)?.enabled === true
      }
    },
    async setGuest(enabled, password) {
      await call('set_guest_account', {
        p_enabled: enabled,
        p_password: enabled ? (password ?? null) : null
      })
    }
  }
}
