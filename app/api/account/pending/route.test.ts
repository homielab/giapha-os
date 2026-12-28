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

const { POST } = await import('./route.cloud')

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

  test('answers 204 when the mail fails, so it cannot block the sign-in', async () => {
    globalThis.fetch = (async () => {
      throw new Error('network down')
    }) as unknown as typeof fetch
    expect((await post()).status).toBe(204)
    expect(consoleError).toHaveBeenCalled()
  })
})
