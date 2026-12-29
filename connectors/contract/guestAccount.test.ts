import type { PGlite } from '@electric-sql/pglite'
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'

import {
  createAccount,
  openPostgres,
  POSTGRES_TIMEOUT_MS,
  queryAs
} from '../testing/postgres'

// The guest account (docs/migrations/20261229120000_add_guest_account.sql) is shared by
// several relatives, so what it may do is the database's rule, checked here on Postgres:
// requests run as the `authenticated` role with the user in the claims, like the site's.

const PASSWORD = 'mot-mat-khau-dai'

let db: PGlite
let admin: string
let member: string

const guestRow = async () =>
  (
    await db.query<{
      id: string
      role: string
      is_active: boolean
      locked_at: string | null
      email: string
      banned: boolean
      password_ok: boolean
    }>(
      `SELECT p.id, p.role, p.is_active, p.locked_at, u.email,
              u.banned_until IS NOT NULL AS banned,
              u.encrypted_password = extensions.crypt($1, u.encrypted_password) AS password_ok
       FROM public.profiles p JOIN auth.users u ON u.id = p.id WHERE p.is_guest`,
      [PASSWORD]
    )
  ).rows[0]

/** `ok`, or what the database answered. */
const attempt = (userId: string, sql: string, params: unknown[] = []) =>
  queryAs<Record<string, unknown>>(db, userId, sql, params).then(
    (rows) => ({ ok: true as const, rows }),
    (error: { code?: string; message: string }) => ({
      ok: false as const,
      code: error.code,
      message: error.message
    })
  )

const turn = (
  userId: string,
  on: boolean,
  password: string | null = PASSWORD
) => attempt(userId, 'SELECT public.set_guest_account($1, $2)', [on, password])

const enabled = async () =>
  (
    await queryAs<{ state: { enabled: boolean } }>(
      db,
      admin,
      'SELECT public.get_guest_account() AS state'
    )
  )[0].state.enabled

beforeAll(async () => {
  db = await openPostgres()
  admin = await createAccount(db, 'admin')
  member = await createAccount(db, 'member')
  await db.query(
    `INSERT INTO public.persons (full_name, gender) VALUES ('Nguyễn Văn An', 'male')`
  )
}, POSTGRES_TIMEOUT_MS)

afterAll(() => db.close())

describe('guest account', () => {
  test('is off until an administrator turns it on, and only they can', async () => {
    expect(await enabled()).toBe(false)
    expect(await turn(member, true)).toMatchObject({
      ok: false,
      message: expect.stringContaining('Access denied.')
    })
    expect(
      await attempt(member, 'SELECT public.get_guest_account()')
    ).toMatchObject({ ok: false })
    expect(await turn(admin, true, 'ngan')).toMatchObject({
      ok: false,
      message: expect.stringContaining('at least 8')
    })
    expect(await guestRow()).toBeUndefined()

    expect(await turn(admin, true)).toMatchObject({ ok: true })
    expect(await enabled()).toBe(true)
    expect(await guestRow()).toMatchObject({
      role: 'member',
      is_active: true,
      email: 'khach@username.invalid',
      banned: false,
      password_ok: true
    })
  })

  test('is not in the users list and cannot get another role', async () => {
    const guest = await guestRow()
    const users = await queryAs<{ id: string }>(
      db,
      admin,
      'SELECT id FROM public.get_admin_users()'
    )
    expect(users.map((user) => user.id).sort()).toEqual([admin, member].sort())
    expect(
      await attempt(admin, 'SELECT public.set_user_role($1, $2)', [
        guest.id,
        'editor'
      ])
    ).toMatchObject({ ok: false, code: '23514' })
    expect((await guestRow()).role).toBe('member')
  })

  test('every table refuses a guest insert, update and delete', async () => {
    const { rows } = await db.query<{ name: string; policies: string[] }>(
      `SELECT c.oid::regclass::text AS name,
              ARRAY(
                SELECT p.polname::text FROM pg_policy p
                WHERE p.polrelid = c.oid AND NOT p.polpermissive
                  AND p.polcmd IN ('a', 'w', 'd')
                  AND pg_get_expr(COALESCE(p.polqual, p.polwithcheck), p.polrelid)
                      LIKE '%NOT private.is_guest()%'
                ORDER BY 1
              ) AS policies
       FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
       WHERE c.relkind = 'r'
         AND (n.nspname = 'public' OR (n.nspname = 'storage' AND c.relname = 'objects'))`
    )
    expect(rows.length).toBeGreaterThan(10)
    // A table without them (a new one whose migration forgot) fails here by name.
    expect(
      rows.filter((table) => table.policies.length !== 3).map((t) => t.name)
    ).toEqual([])
  })

  test('a guest reads, and writes nothing', async () => {
    const guest = (await guestRow()).id
    const read = await attempt(guest, 'SELECT id FROM public.persons')
    expect(read.ok && read.rows.length).toBe(1)

    const event = `INSERT INTO public.custom_events (name, event_date) VALUES ('Giỗ', '2026-01-01') RETURNING id`
    expect(await attempt(guest, event)).toMatchObject({
      ok: false,
      code: '42501'
    })
    // Members still can: the rule is about the guest alone.
    expect(await attempt(member, event)).toMatchObject({ ok: true })

    // An event that is the guest's own on paper: still not theirs to change.
    await db.query(
      `INSERT INTO public.custom_events (name, event_date, created_by) VALUES ('Tết', '2026-02-17', $1)`,
      [guest]
    )
    for (const sql of [
      `UPDATE public.custom_events SET name = 'x' RETURNING id`,
      `DELETE FROM public.custom_events RETURNING id`,
      `UPDATE public.persons SET full_name = 'x' RETURNING id`,
      `DELETE FROM public.persons RETURNING id`
    ]) {
      expect(await attempt(guest, sql)).toMatchObject({ ok: true, rows: [] })
    }
    expect(
      await attempt(
        guest,
        `INSERT INTO public.persons (full_name, gender) VALUES ('x', 'male')`
      )
    ).toMatchObject({ ok: false, code: '42501' })
    expect(
      await attempt(guest, 'SELECT public.set_guest_account(true, $1)', [
        'mat-khau-cua-khach'
      ])
    ).toMatchObject({ ok: false })

    const { rows } = await db.query<{ events: number; name: string }>(
      `SELECT (SELECT count(*)::int FROM public.custom_events) AS events,
              (SELECT full_name FROM public.persons) AS name`
    )
    expect(rows[0]).toEqual({ events: 2, name: 'Nguyễn Văn An' })
  })

  test('a password or address change from the sign-in service does not take', async () => {
    const guest = (await guestRow()).id
    // What the service writes for "change my password" and on every sign-in.
    await db.query(
      `UPDATE auth.users SET encrypted_password = 'other', email = 'me@example.test',
              phone = '1', banned_until = now(), last_sign_in_at = now()
       WHERE id = $1`,
      [guest]
    )
    expect(await guestRow()).toMatchObject({
      email: 'khach@username.invalid',
      banned: false,
      password_ok: true
    })
    const { rows } = await db.query<{
      signed_in: boolean
      phone: string | null
    }>(
      'SELECT last_sign_in_at IS NOT NULL AS signed_in, phone FROM auth.users WHERE id = $1',
      [guest]
    )
    expect(rows[0]).toEqual({ signed_in: true, phone: null })

    // Other accounts keep changing theirs.
    await db.query(
      `UPDATE auth.users SET encrypted_password = 'other' WHERE id = $1`,
      [member]
    )
    const other = await db.query<{ encrypted_password: string }>(
      'SELECT encrypted_password FROM auth.users WHERE id = $1',
      [member]
    )
    expect(other.rows[0].encrypted_password).toBe('other')
  })

  test('off locks it, ends its sessions and hides the data; on again brings it back', async () => {
    const guest = (await guestRow()).id
    await db.query('INSERT INTO auth.sessions (user_id) VALUES ($1), ($2)', [
      guest,
      member
    ])

    expect(await turn(admin, false, null)).toMatchObject({ ok: true })
    expect(await enabled()).toBe(false)
    const off = await guestRow()
    expect(off).toMatchObject({ is_active: false, banned: true })
    expect(off.locked_at).not.toBeNull()
    const sessions = await db.query<{ user_id: string }>(
      'SELECT user_id FROM auth.sessions'
    )
    expect(sessions.rows.map((row) => row.user_id)).toEqual([member])
    // A request with a token that has not run out yet.
    expect(await attempt(guest, 'SELECT id FROM public.persons')).toEqual({
      ok: true,
      rows: []
    })
    // Off twice is fine.
    expect(await turn(admin, false, null)).toMatchObject({ ok: true })

    expect(await turn(admin, true, 'mat-khau-moi-hon')).toMatchObject({
      ok: true
    })
    const on = await guestRow()
    expect(on).toMatchObject({
      id: guest,
      is_active: true,
      locked_at: null,
      banned: false,
      password_ok: false
    })
    const read = await attempt(guest, 'SELECT id FROM public.persons')
    expect(read.ok && read.rows.length).toBe(1)
  })

  test(
    'an account that already has the username is left alone',
    async () => {
      const other = await openPostgres()
      try {
        const owner = await createAccount(other, 'admin')
        await queryAs(
          other,
          owner,
          `SELECT public.admin_create_user('khach@username.invalid', $1, 'member', true)`,
          [PASSWORD]
        )
        const result = await queryAs(
          other,
          owner,
          'SELECT public.set_guest_account(true, $1)',
          [PASSWORD]
        ).then(
          () => 'ok',
          (error: Error) => error.message
        )
        expect(result).toContain('The guest username is taken.')
      } finally {
        await other.close()
      }
    },
    POSTGRES_TIMEOUT_MS
  )
})
