import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'

import {
  fakeSupabase,
  type FakeCall,
  type FakeResult
} from '@/connectors/cloud/testing/fakeSupabase'
import {
  getMessages,
  type TranslationKey,
  type TranslationValues
} from '@/lib/i18n/messages'
import packageJson from '@/package.json'

// The install and upgrade server actions (app/actions/migrations.ts) with Supabase, the
// database driver, translations and the Next.js cache replaced. A non-admin must be
// refused before anything reaches the database.
const vi = getMessages('vi')

let isAdmin = false
let currentUser: { id: string } | null = null
let respond: (call: FakeCall) => FakeResult = () => ({ data: [] })
let calls: FakeCall[] = []
const getSupabase = mock(async () => {
  const fake = fakeSupabase((call) => respond(call))
  calls = fake.calls
  return fake.client
})
const revalidatePath = mock((path: string) => {
  void path
})

// postgres(): the tagged client of a transaction and the pool it came from.
let migrationSqlFails = false
const databaseEnd = mock(async (options?: unknown) => {
  void options
})
const transaction = Object.assign(
  async (strings: TemplateStringsArray, ...values: unknown[]) => {
    void strings
    void values
    return []
  },
  {
    unsafe: async (sql: string) => {
      if (migrationSqlFails && !sql.includes('app_migrations'))
        throw new Error('syntax error')
      return []
    }
  }
)
const database = {
  unsafe: async () => [],
  begin: async (run: (tx: typeof transaction) => Promise<unknown>) =>
    run(transaction),
  end: databaseEnd
}
const postgres = mock((url: string, options: unknown) => {
  void url
  void options
  return database
})

mock.module('@/connectors/cloud/serverSession', () => ({
  getIsAdmin: async () => isAdmin,
  // Not used here; mock.module outlives the file, so keep every export.
  getUser: async () => currentUser,
  getProfile: async () => null,
  getPersonById: async () => ({ person: null, error: null }),
  getSupabase
}))
mock.module('@/lib/i18n/server', () => ({
  getServerTranslations: async () => ({
    locale: 'vi',
    dictionary: vi,
    t: (key: TranslationKey, values?: TranslationValues) => {
      void values
      return vi[key]
    }
  })
}))
mock.module('next/cache', () => ({ revalidatePath }))
mock.module('postgres', () => ({ default: postgres }))

const { getMigrationStatus, runPendingMigrations } =
  await import('@/app/actions/migrations')

const originalFetch = globalThis.fetch
const originalError = console.error
const originalDatabaseUrl = process.env.SUPABASE_DB_URL
let fetchedVersion: string | null = packageJson.version
const fetchMock = mock(async (url: unknown) => {
  void url
  if (fetchedVersion === null) return new Response('nope', { status: 500 })
  return Response.json({ version: fetchedVersion })
})

beforeEach(() => {
  isAdmin = false
  currentUser = null
  respond = () => ({ data: [] })
  calls = []
  migrationSqlFails = false
  fetchedVersion = packageJson.version
  process.env.SUPABASE_DB_URL = 'postgres://user:pass@localhost:5432/db'
  globalThis.fetch = fetchMock as unknown as typeof fetch
  console.error = () => {}
  getSupabase.mockClear()
  revalidatePath.mockClear()
  postgres.mockClear()
  databaseEnd.mockClear()
  fetchMock.mockClear()
})

afterEach(() => {
  globalThis.fetch = originalFetch
  console.error = originalError
  if (originalDatabaseUrl === undefined) delete process.env.SUPABASE_DB_URL
  else process.env.SUPABASE_DB_URL = originalDatabaseUrl
})

describe('migration server actions', () => {
  test('runPendingMigrations refuses a non-admin without touching the database', async () => {
    const result = (await runPendingMigrations()) as { error?: string }
    expect(result.error).toBe(vi.migrationAccessDenied)
    expect(getSupabase).not.toHaveBeenCalled()
    expect(calls).toEqual([])
    expect(postgres).not.toHaveBeenCalled()
    expect(fetchMock).not.toHaveBeenCalled()
    expect(revalidatePath).not.toHaveBeenCalled()
  })

  test('getMigrationStatus gives a non-admin only the file list', async () => {
    const status = await getMigrationStatus()
    expect(status.error).toBe(vi.migrationAccessDenied)
    expect(status.databaseReachable).toBe(false)
    expect(status.migrations.length).toBeGreaterThan(1)
    expect(status.migrations.every((m) => m.appliedAt === null)).toBe(true)
    expect(postgres).not.toHaveBeenCalled()
    expect(fetchMock).not.toHaveBeenCalled()
  })
})

describe('runPendingMigrations', () => {
  beforeEach(() => {
    isAdmin = true
  })

  test('stops when this copy of the app is outdated', async () => {
    fetchedVersion = '999.0.0'
    expect(await runPendingMigrations()).toEqual({
      success: false,
      error: vi.sourceOutdatedError
    })
    expect(postgres).not.toHaveBeenCalled()
  })

  test('stops when the latest version cannot be read', async () => {
    fetchedVersion = null
    expect(await runPendingMigrations()).toEqual({
      success: false,
      error: vi.sourceVersionCheckError
    })
    expect(postgres).not.toHaveBeenCalled()
  })

  test('stops without a database URL', async () => {
    delete process.env.SUPABASE_DB_URL
    expect(await runPendingMigrations()).toEqual({
      success: false,
      error: vi.databaseConfigMissing
    })
    expect(postgres).not.toHaveBeenCalled()
  })

  test('names the file of a failed migration and closes the connection', async () => {
    migrationSqlFails = true
    const result = await runPendingMigrations()
    expect(result).toEqual({
      success: false,
      error: vi.migrationFailed
    })
    expect(databaseEnd).toHaveBeenCalledTimes(1)
  })

  test('applies every pending migration', async () => {
    const result = await runPendingMigrations()
    expect(result).toMatchObject({ success: true })
    expect((result as { applied: string[] }).applied[0]).toBe('docs/schema.sql')
    expect(databaseEnd).toHaveBeenCalledTimes(1)
  })
})
