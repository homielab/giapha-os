import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'

let version: unknown = { data: '20990101000000_x', error: null }
mock.module('@/connectors/cloud/publicClient', () => ({
  publicClient: () => ({ rpc: async () => version })
}))

const { GET, OPTIONS } = await import('./route.cloud')

describe('GET /api/app/connect', () => {
  const ENV = {
    NEXT_PUBLIC_SUPABASE_URL: 'https://abc.supabase.co',
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY: 'pk_test',
    SUPABASE_SECRET_KEY: 'secret-never-sent',
    SUPABASE_SERVICE_ROLE_KEY: 'service-never-sent'
  }
  const saved: Record<string, string | undefined> = {}

  beforeEach(() => {
    for (const [key, value] of Object.entries(ENV)) {
      saved[key] = process.env[key]
      process.env[key] = value
    }
    version = { data: '20990101000000_x', error: null }
  })
  afterEach(() => {
    for (const key of Object.keys(ENV)) {
      if (saved[key] === undefined) delete process.env[key]
      else process.env[key] = saved[key]
    }
  })

  test('says where the data source is, to any origin, and nothing secret', async () => {
    const response = await GET()
    expect(response.status).toBe(200)
    expect(response.headers.get('access-control-allow-origin')).toBe('*')
    expect(response.headers.get('cache-control')).toBe('no-store')
    const body = await response.json()
    expect(Object.keys(body).sort()).toEqual([
      'name',
      'publishableKey',
      'schemaVersion',
      'supabaseUrl'
    ])
    expect(body.supabaseUrl).toBe('https://abc.supabase.co')
    expect(body.publishableKey).toBe('pk_test')
    expect(body.schemaVersion).toBe('20990101000000_x')
    expect(typeof body.name).toBe('string')
    expect(JSON.stringify(body)).not.toContain('never-sent')
  })

  test('a database that cannot say its version is reported as unknown', async () => {
    version = { data: null, error: { message: 'no such function' } }
    expect((await (await GET()).json()).schemaVersion).toBeNull()
  })

  test('503 when the site has no Supabase configured', async () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL
    const response = await GET()
    expect(response.status).toBe(503)
    expect(response.headers.get('access-control-allow-origin')).toBe('*')
  })

  test('answers the preflight', () => {
    const response = OPTIONS()
    expect(response.status).toBe(204)
    expect(response.headers.get('access-control-allow-origin')).toBe('*')
  })
})
