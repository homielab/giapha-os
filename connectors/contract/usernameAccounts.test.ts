import type { PGlite } from '@electric-sql/pglite'
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'

import {
  createAccount,
  openPostgres,
  POSTGRES_TIMEOUT_MS,
  queryAs
} from '../testing/postgres'

// Username accounts (`<username>@username.invalid`) are made by an administrator only
// (docs/migrations/20261229180000_username_accounts_by_administrators.sql). The sign-in
// service writes auth.users with no signed-in user of its own, which is what a plain
// query of these tests is; an administrator's request carries the administrator.

const PASSWORD = 'mot-mat-khau-dai'

let db: PGlite
let admin: string
let member: string

/** `ok`, or the database's error code. */
const outcome = (work: Promise<unknown>) =>
  work.then(
    () => 'ok',
    (error: { code?: string }) => error.code
  )

const signUp = (email: string) =>
  outcome(db.query('INSERT INTO auth.users (email) VALUES ($1)', [email]))

const emails = async () =>
  (await db.query<{ email: string }>('SELECT email FROM auth.users')).rows.map(
    (row) => row.email
  )

beforeAll(async () => {
  db = await openPostgres()
  admin = await createAccount(db, 'admin')
  member = await createAccount(db, 'member')
}, POSTGRES_TIMEOUT_MS)

afterAll(() => db.close())

describe('username accounts', () => {
  test('a sign-up cannot take a username address', async () => {
    expect(await signUp('x@username.invalid')).toBe('23514')
    expect(await signUp('X@Username.INVALID')).toBe('23514')
    expect(await emails()).not.toContain('x@username.invalid')

    expect(await signUp('relative@example.test')).toBe('ok')
    // An account without an address (a phone or anonymous sign-in) is not a username.
    expect(
      await outcome(db.query('INSERT INTO auth.users (email) VALUES (NULL)'))
    ).toBe('ok')
  })

  test('an account cannot change its address into a username', async () => {
    const change = (id: string) =>
      outcome(
        db.query(
          `UPDATE auth.users SET email = 'sneak@username.invalid' WHERE id = $1`,
          [id]
        )
      )
    expect(await change(member)).toBe('23514')
    expect(await emails()).not.toContain('sneak@username.invalid')
  })

  test('an administrator creates one, and it keeps working', async () => {
    const create = (userId: string) =>
      outcome(
        queryAs(
          db,
          userId,
          `SELECT public.admin_create_user('bactu@username.invalid', $1, 'member', true)`,
          [PASSWORD]
        )
      )
    expect(await create(member)).not.toBe('ok')
    expect(await create(admin)).toBe('ok')
    expect(await emails()).toContain('bactu@username.invalid')

    // What the sign-in service does on a sign-in: the row is written again, same address.
    expect(
      await outcome(
        db.query(
          `UPDATE auth.users SET last_sign_in_at = now(), email = email
           WHERE email = 'bactu@username.invalid'`
        )
      )
    ).toBe('ok')
  })
})
