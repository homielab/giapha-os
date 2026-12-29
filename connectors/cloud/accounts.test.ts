import type { SupabaseClient } from '@supabase/supabase-js'
import { describe, expect, test } from 'bun:test'

import { ConnectorError } from '../errors'
import { createCloudAccounts } from './accounts'
import { createCloudSession } from './session'
import { fakeSupabase, type FakeResult } from './testing/fakeSupabase'

type AuthAnswer = {
  data?: { session?: object | null } | null
  error?: { code?: string; message: string } | null
}

function setup(
  auth: Record<string, (...args: unknown[]) => Promise<AuthAnswer>> = {},
  respond: () => FakeResult = () => ({ data: null })
) {
  const fake = fakeSupabase(respond)
  const client = { ...fake.client, auth } as unknown as SupabaseClient
  return { accounts: createCloudAccounts(client), calls: fake.calls }
}

describe('cloud accounts: signing in', () => {
  test('a password that is accepted signs in', async () => {
    const seen: unknown[] = []
    const { accounts } = setup({
      signInWithPassword: async (credentials) => {
        seen.push(credentials)
        return { data: { session: {} }, error: null }
      }
    })
    expect(await accounts.signIn('a@x.com', 'secret')).toEqual({
      signedIn: true,
      error: null
    })
    expect(seen).toEqual([{ email: 'a@x.com', password: 'secret' }])
  })

  test('a username signs in as its internal address, whatever the capitals', async () => {
    const seen: unknown[] = []
    const { accounts } = setup({
      signInWithPassword: async (credentials) => {
        seen.push(credentials)
        return { data: { session: {} }, error: null }
      }
    })
    await accounts.signIn(' BacTu ', 'secret')
    await accounts.signIn('Lan@Example.com', 'secret')
    expect(seen).toEqual([
      { email: 'bactu@username.invalid', password: 'secret' },
      { email: 'lan@example.com', password: 'secret' }
    ])
  })

  test('a refusal is answered with its code and message, not thrown', async () => {
    const { accounts } = setup({
      signInWithPassword: async () => ({
        data: { session: null },
        error: { code: 'invalid_credentials', message: 'Invalid login' }
      })
    })
    expect(await accounts.signIn('a@x.com', 'wrong')).toEqual({
      signedIn: false,
      error: { code: 'invalid_credentials', message: 'Invalid login' }
    })
  })

  test('a sign-up waiting for its email is not signed in', async () => {
    const seen: unknown[] = []
    const { accounts } = setup({
      signUp: async (request) => {
        seen.push(request)
        return { data: { session: null }, error: null }
      }
    })
    expect(
      await accounts.signUp('a@x.com', 'secret', 'https://x/auth/callback')
    ).toEqual({ signedIn: false, error: null })
    expect(seen).toEqual([
      {
        email: 'a@x.com',
        password: 'secret',
        options: { emailRedirectTo: 'https://x/auth/callback' }
      }
    ])
  })

  test('nobody signs up as a username account', async () => {
    const seen: unknown[] = []
    const { accounts } = setup({
      signUp: async (request) => {
        seen.push(request)
        return { data: { session: {} }, error: null }
      }
    })
    const refused = await accounts.signUp(
      ' BacTu@Username.Invalid ',
      'secret',
      'https://x/auth/callback'
    )
    expect(refused.signedIn).toBe(false)
    expect(refused.error?.code).toBe('email_address_invalid')
    expect(seen).toEqual([])
  })

  test('signing out rejects when the server refuses', async () => {
    const ok = setup({ signOut: async () => ({ error: null }) })
    await ok.accounts.signOut()
    const failing = setup({
      signOut: async () => ({ error: { message: 'network' } })
    })
    await expect(failing.accounts.signOut()).rejects.toThrow('network')
  })
})

describe('cloud accounts: user management', () => {
  test('each change calls its database function', async () => {
    const { accounts, calls } = setup()
    await accounts.setRole('u1', 'editor')
    await accounts.setActive('u1', false)
    await accounts.remove('u1')
    await accounts.create({
      email: 'n@x.com',
      password: 'secret-password',
      role: 'member',
      active: true
    })
    expect(calls.map((call) => [call.table, call.payload])).toEqual([
      ['rpc:set_user_role', { target_user_id: 'u1', new_role: 'editor' }],
      [
        'rpc:set_user_active_status',
        { target_user_id: 'u1', new_status: false }
      ],
      ['rpc:delete_user', { target_user_id: 'u1' }],
      [
        'rpc:admin_create_user',
        {
          new_email: 'n@x.com',
          new_password: 'secret-password',
          new_role: 'member',
          new_active: true
        }
      ]
    ])
  })

  test('lists the accounts, and none when the function answers nothing', async () => {
    const users = [{ id: 'u1', email: 'a@x.com' }]
    expect(await setup({}, () => ({ data: users })).accounts.list()).toEqual(
      users as never
    )
    expect(await setup().accounts.list()).toEqual([])
  })

  test('a refused change rejects with the message of the database', async () => {
    const { accounts } = setup({}, () => ({
      error: { code: '42501', message: 'Access denied.' }
    }))
    const error = await accounts.remove('u1').catch((e: unknown) => e)
    expect(error).toBeInstanceOf(ConnectorError)
    expect((error as ConnectorError).code).toBe('permission')
    expect((error as ConnectorError).message).toBe('Access denied.')
  })
})

describe('cloud session', () => {
  const session = (
    user: { id: string; email?: string } | null,
    respond: () => FakeResult
  ) => {
    const fake = fakeSupabase(respond)
    const client = {
      ...fake.client,
      auth: { getUser: async () => ({ data: { user } }) }
    } as unknown as SupabaseClient
    return { session: createCloudSession(client), calls: fake.calls }
  }

  test('nobody signed in: null, and no profile is read', async () => {
    const { session: s, calls } = session(null, () => ({ data: null }))
    expect(await s.current()).toBeNull()
    expect(calls).toHaveLength(0)
  })

  test('the user with their own profile', async () => {
    const profile = { id: 'u1', role: 'member', is_active: false }
    const { session: s, calls } = session(
      { id: 'u1', email: 'a@x.com' },
      () => ({ data: profile })
    )
    expect(await s.current()).toEqual({
      user: { id: 'u1', email: 'a@x.com' },
      profile
    } as never)
    expect(calls[0].table).toBe('profiles')
    expect(calls[0].filters).toEqual([['eq', 'id', 'u1']])
  })
})

describe('cloud accounts: the guest account', () => {
  test('reads whether it is on', async () => {
    const { accounts, calls } = setup({}, () => ({ data: { enabled: true } }))
    expect(await accounts.guest()).toEqual({ enabled: true })
    expect(calls[0].table).toBe('rpc:get_guest_account')
  })

  test('a database from before it has none, another failure is a failure', async () => {
    const old = setup({}, () => ({
      error: { code: 'PGRST202', message: 'Could not find the function' }
    }))
    expect(await old.accounts.guest()).toBeNull()

    const denied = setup({}, () => ({
      error: { code: 'P0001', message: 'Access denied.' }
    }))
    expect(denied.accounts.guest()).rejects.toBeInstanceOf(ConnectorError)
  })

  test('on sends the password, off never does', async () => {
    const { accounts, calls } = setup()
    await accounts.setGuest(true, 'long-enough')
    await accounts.setGuest(false, 'long-enough')
    expect(calls.map((call) => [call.table, call.payload])).toEqual([
      ['rpc:set_guest_account', { p_enabled: true, p_password: 'long-enough' }],
      ['rpc:set_guest_account', { p_enabled: false, p_password: null }]
    ])
  })
})
