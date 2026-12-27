import { describe, expect, test } from 'bun:test'

import { LOCAL_USER_ID } from '@/core'

import { openSqlite } from '../testing/sqlite'

describe('local connector: one user', () => {
  test('the session is an active administrator, and there are no accounts', async () => {
    const db = await openSqlite()
    try {
      const session = await db.session.current()
      expect(session?.user.id).toBe(LOCAL_USER_ID)
      expect(session?.profile).toMatchObject({ role: 'admin', is_active: true })
      expect(db.capabilities.accounts).toBe(false)
      expect(db.accounts).toBeNull()
    } finally {
      db.close()
    }
  })
})
