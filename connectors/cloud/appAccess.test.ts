import type { SupabaseClient } from '@supabase/supabase-js'
import { describe, expect, test } from 'bun:test'

import { accountOfToken, bearerToken, readSchemaVersion } from './appAccess'

const request = (authorization?: string) =>
  new Request('https://tree.example.com/api/account/pending', {
    method: 'POST',
    headers: authorization ? { authorization } : {}
  })

describe('bearerToken', () => {
  test('reads the token of a Bearer header only', () => {
    expect(bearerToken(request('Bearer abc.def'))).toBe('abc.def')
    expect(bearerToken(request('bearer abc'))).toBe('abc')
    expect(bearerToken(request('Basic abc'))).toBeNull()
    expect(bearerToken(request('Bearer '))).toBeNull()
    expect(bearerToken(request('Bearer a b'))).toBeNull()
    expect(bearerToken(request())).toBeNull()
  })
})

describe('readSchemaVersion', () => {
  const clientAnswering = (answer: unknown) =>
    ({
      rpc: async (name: string) => {
        expect(name).toBe('schema_version')
        if (answer instanceof Error) throw answer
        return answer
      }
    }) as unknown as SupabaseClient

  test('the name the database gives', async () => {
    const client = clientAnswering({ data: '2026_x', error: null })
    expect(await readSchemaVersion(client)).toBe('2026_x')
  })

  test('null when the database cannot say', async () => {
    for (const answer of [
      { data: null, error: { message: 'permission denied' } },
      { data: null, error: null },
      { data: 7, error: null },
      new Error('network down')
    ]) {
      expect(await readSchemaVersion(clientAnswering(answer))).toBeNull()
    }
    expect(await readSchemaVersion(null)).toBeNull()
  })
})

describe('accountOfToken', () => {
  const client = (
    user: { id: string; email?: string } | null,
    profile: unknown = null
  ) => {
    const seen: { token?: string; id?: unknown } = {}
    return {
      seen,
      client: {
        auth: {
          getUser: async (token: string) => {
            seen.token = token
            return user
              ? { data: { user }, error: null }
              : { data: { user: null }, error: { message: 'bad jwt' } }
          }
        },
        from: () => ({
          select: () => ({
            eq: (_column: string, id: unknown) => {
              seen.id = id
              return { maybeSingle: async () => ({ data: profile }) }
            }
          })
        })
      } as unknown as SupabaseClient
    }
  }

  test('the account the auth server names for the token, with its profile', async () => {
    const profile = { role: 'member', is_active: false }
    const fake = client({ id: 'u1', email: 'new@example.com' }, profile)
    expect(await accountOfToken('tok', fake.client)).toEqual({
      user: { id: 'u1', email: 'new@example.com' },
      profile
    })
    expect(fake.seen).toEqual({ token: 'tok', id: 'u1' })
  })

  test('nobody for a token the auth server refuses, and no profile is read', async () => {
    const fake = client(null)
    expect(await accountOfToken('forged', fake.client)).toBeNull()
    expect(fake.seen.id).toBeUndefined()
    expect(await accountOfToken('tok', null)).toBeNull()
  })
})
