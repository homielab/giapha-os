import {
  afterEach,
  beforeEach,
  describe,
  expect,
  mock,
  spyOn,
  test
} from 'bun:test'

import {
  fakeSupabase,
  type FakeCall,
  type FakeResult
} from '@/connectors/cloud/testing/fakeSupabase'

// The signed-in account of the session cookie.
let currentUser: { id: string; email: string } | null = null
let currentProfile: { role: string; is_active: boolean } | null = null

mock.module('@/connectors/cloud/serverSession', () => ({
  getIsAdmin: async () => false,
  getUser: async () => currentUser,
  getProfile: async () => currentProfile,
  getPersonById: async () => ({ person: null, error: null }),
  getSupabase: async () => ({})
}))

// The service-role client of the approval email: one administrator and a
// user_approval_requests table that keeps the request of the first email.
let approvalRequest: Record<string, unknown> | null = null
const adminRespond = (call: FakeCall): FakeResult => {
  if (call.table === 'profiles') return { data: [{ id: 'a1' }] }
  if (call.op === 'select') return { data: approvalRequest }
  if (call.op === 'upsert') {
    approvalRequest = { ...(call.payload as object), id: 'req1' }
    return { data: { id: 'req1' } }
  }
  return { data: [{ id: 'req1' }] }
}
mock.module('@/connectors/cloud/admin', () => ({
  getAdminSupabase: () => ({
    from: (table: string) => fakeSupabase(adminRespond).client.from(table),
    auth: {
      admin: {
        getUserById: async () => ({ data: { user: { email: 'a@x.com' } } })
      }
    }
  })
}))

// The app's own sign-in: the auth server knows one access token, and the profile is read
// as its account.
let tokenAccount: {
  id: string
  email: string
  profile: { role: string; is_active: boolean }
} | null = null
mock.module('@/connectors/cloud/publicClient', () => ({
  publicClient: (accessToken?: string) => ({
    auth: {
      getUser: async (token: string) =>
        tokenAccount && token === 'good-token' && accessToken === token
          ? { data: { user: tokenAccount }, error: null }
          : { data: { user: null }, error: { message: 'invalid JWT' } }
    },
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({ data: tokenAccount?.profile ?? null })
        })
      })
    })
  })
}))

const { POST, OPTIONS } = await import('./route.cloud')

const post = (
  headers: Record<string, string> = { 'sec-fetch-site': 'same-origin' }
) =>
  POST(
    new Request('https://tree.example.com/api/account/pending', {
      method: 'POST',
      headers
    })
  )

describe('POST /api/account/pending', () => {
  const ENV = {
    RESEND_API_KEY: 'key',
    RESEND_FROM_EMAIL: 'noreply@example.com',
    APP_URL: 'https://tree.example.com',
    ADMIN_NOTIFICATION_EMAIL: undefined
  }
  const savedEnv: Record<string, string | undefined> = {}
  const realFetch = globalThis.fetch
  let emails: { to: unknown; subject: unknown }[] = []
  let consoleError: ReturnType<typeof spyOn>

  beforeEach(() => {
    for (const [key, value] of Object.entries(ENV)) {
      savedEnv[key] = process.env[key]
      if (value === undefined) delete process.env[key]
      else process.env[key] = value
    }
    approvalRequest = null
    emails = []
    globalThis.fetch = (async (_url: string, init: { body: string }) => {
      emails.push(JSON.parse(init.body))
      return new Response('{}')
    }) as unknown as typeof fetch
    currentUser = { id: 'u1', email: 'new@example.com' }
    currentProfile = { role: 'member', is_active: false }
    consoleError = spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    for (const key of Object.keys(ENV)) {
      if (savedEnv[key] === undefined) delete process.env[key]
      else process.env[key] = savedEnv[key]
    }
    globalThis.fetch = realFetch
    currentUser = null
    currentProfile = null
    tokenAccount = null
    consoleError.mockRestore()
  })

  test('mails the administrators once for a member waiting for approval', async () => {
    expect((await post()).status).toBe(204)
    expect(emails).toHaveLength(1)
    expect(emails[0].to).toEqual(['a@x.com'])
    expect(String(emails[0].subject)).toContain('new@example.com')
    // Signing in again while the request is open sends nothing new.
    expect((await post()).status).toBe(204)
    expect(emails).toHaveLength(1)
    expect(approvalRequest?.user_id).toBe('u1')
  })

  test('sends nothing for admins, active accounts or without a session', async () => {
    for (const [user, profile] of [
      [currentUser, { role: 'admin', is_active: true }],
      [currentUser, { role: 'admin', is_active: false }],
      [currentUser, { role: 'member', is_active: true }],
      [null, null]
    ] as const) {
      currentUser = user
      currentProfile = profile
      expect((await post()).status).toBe(204)
    }
    expect(emails).toHaveLength(0)
    expect(approvalRequest).toBeNull()
  })

  test('refuses a request from another site, or one that names no origin', async () => {
    const refused: Record<string, string>[] = [
      { 'sec-fetch-site': 'cross-site' },
      { origin: 'https://evil.example' },
      {}
    ]
    for (const headers of refused) {
      expect((await post(headers)).status).toBe(403)
    }
    expect(emails).toHaveLength(0)
    expect(approvalRequest).toBeNull()
  })

  describe('from the app, with an access token instead of the cookie', () => {
    const fromApp = (token: string) =>
      post({
        authorization: `Bearer ${token}`,
        origin: 'tauri://localhost',
        'sec-fetch-site': 'cross-site'
      })

    beforeEach(() => {
      // Nobody is signed in on the site itself.
      currentUser = null
      currentProfile = null
      tokenAccount = {
        id: 'u2',
        email: 'app@example.com',
        profile: { role: 'member', is_active: false }
      }
    })

    test('mails the administrators for the account of the token, from any origin', async () => {
      const response = await fromApp('good-token')
      expect(response.status).toBe(204)
      expect(response.headers.get('access-control-allow-origin')).toBe('*')
      expect(emails).toHaveLength(1)
      expect(String(emails[0].subject)).toContain('app@example.com')
      expect(approvalRequest?.user_id).toBe('u2')
    })

    test('a token the auth server refuses sends nothing', async () => {
      expect((await fromApp('forged-token')).status).toBe(204)
      expect(emails).toHaveLength(0)
      expect(approvalRequest).toBeNull()
    })

    test('a token never falls back to the cookie of the browser', async () => {
      currentUser = { id: 'u1', email: 'new@example.com' }
      currentProfile = { role: 'member', is_active: false }
      expect((await fromApp('forged-token')).status).toBe(204)
      expect(emails).toHaveLength(0)
    })

    test('sends nothing for an active account', async () => {
      tokenAccount!.profile = { role: 'member', is_active: true }
      expect((await fromApp('good-token')).status).toBe(204)
      expect(emails).toHaveLength(0)
    })

    test('answers the preflight for the Authorization header', () => {
      const response = OPTIONS()
      expect(response.status).toBe(204)
      expect(response.headers.get('access-control-allow-origin')).toBe('*')
      expect(response.headers.get('access-control-allow-headers')).toContain(
        'authorization'
      )
    })
  })

  test('answers 204 when the mail fails, so it cannot block the sign-in', async () => {
    globalThis.fetch = (async () => {
      throw new Error('network down')
    }) as unknown as typeof fetch
    expect((await post()).status).toBe(204)
    expect(consoleError).toHaveBeenCalled()
  })
})
