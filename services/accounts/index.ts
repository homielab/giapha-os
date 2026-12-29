import type { Accounts } from '@/connectors'
import type { UserRole } from '@/core/types'
import type { TranslationKey } from '@/lib/i18n/messages'
import {
  knownUserAdminErrorKey,
  userAdminErrorKey,
  type UserAdminAction,
  type UserAdminDatabaseError
} from '@/utils/userAdminErrors'
import { isUsernameAccount, newAccountName } from '@/utils/username'

/** The sign-in name of the shared read-only account, fixed by the database. */
export const GUEST_USERNAME = 'khach'

/** The same minimum as `admin_create_user` in docs/schema.sql and the form. */
export const MIN_PASSWORD_LENGTH = 8

/** `error`: the message to show, `null` when the change was made. */
export interface AccountChangeResult {
  error: TranslationKey | null
  /** With `usernameInvalidTry`: the username to offer instead. */
  suggestion?: string
}

/** What the "add a user" form holds, as typed. */
export interface NewAccountInput {
  email?: string | null
  password?: string | null
  role?: string | null
  active: boolean
}

const ROLES: readonly string[] = ['admin', 'editor', 'member']

// Who may change accounts is the data source's rule: each of its functions refuses anyone
// but an active administrator. A data source without accounts answers the same way.
async function change(
  accounts: Accounts | null,
  action: UserAdminAction,
  run: (accounts: Accounts) => Promise<void>
): Promise<AccountChangeResult> {
  if (!accounts) return { error: 'userAdminAccessDenied' }
  try {
    await run(accounts)
    return { error: null }
  } catch (caught) {
    const error = (caught ?? {}) as UserAdminDatabaseError
    if (!knownUserAdminErrorKey(error)) {
      console.error(`Failed to change an account (${action}):`, caught)
    }
    return { error: userAdminErrorKey(action, error) }
  }
}

/** Every method below never rejects: a refusal or a failure is the `error` to show. */
export function setAccountRole(
  accounts: Accounts | null,
  userId: string,
  role: UserRole
): Promise<AccountChangeResult> {
  return change(accounts, 'role', (source) => source.setRole(userId, role))
}

export function setAccountActive(
  accounts: Accounts | null,
  userId: string,
  active: boolean
): Promise<AccountChangeResult> {
  return change(accounts, 'status', (source) =>
    source.setActive(userId, active)
  )
}

export function removeAccount(
  accounts: Accounts | null,
  userId: string
): Promise<AccountChangeResult> {
  return change(accounts, 'delete', (source) => source.remove(userId))
}

/**
 * Turns the shared read-only account on (with the password relatives will type, set anew
 * each time) or off.
 */
export function setGuestAccount(
  accounts: Accounts | null,
  enabled: boolean,
  password?: string | null
): Promise<AccountChangeResult> {
  if (enabled && (password ?? '').length < MIN_PASSWORD_LENGTH) {
    return Promise.resolve({ error: 'userAdminPasswordTooShort' })
  }
  return change(accounts, 'guest', (source) =>
    source.setGuest(enabled, enabled ? (password ?? undefined) : undefined)
  )
}

/** Checks the form before the data source is asked; it checks again itself. */
export async function createAccount(
  accounts: Accounts | null,
  input: NewAccountInput
): Promise<AccountChangeResult> {
  if (!accounts) return { error: 'userAdminAccessDenied' }

  const role = input.role || 'member'
  if (!ROLES.includes(role)) return { error: 'invalidUserRole' }

  const { email, password } = input
  if (!email || !password) return { error: 'emailPasswordRequired' }
  if (password.length < MIN_PASSWORD_LENGTH) {
    return { error: 'userAdminPasswordTooShort' }
  }

  const name = newAccountName(email)
  if ('error' in name) return name

  const result = await change(accounts, 'create', async (source) => {
    // Older accounts are kept as they were typed, and the database tells
    // "Lan@Example.com" from "lan@example.com": the same person must not get two.
    const existing = await source.list()
    if (existing.some((user) => user.email?.toLowerCase() === name.email)) {
      throw { code: 'unique', message: 'This account already exists.' }
    }
    await source.create({
      email: name.email,
      password,
      role: role as UserRole,
      active: input.active
    })
  })
  return result.error === 'userAdminEmailTaken' && isUsernameAccount(name.email)
    ? { error: 'usernameTaken' }
    : result
}
