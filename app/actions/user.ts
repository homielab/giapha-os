'use server'

import { revalidatePath } from 'next/cache'

import type { Accounts } from '@/connectors'
import { notifyAdminIfPending } from '@/connectors/cloud/approvalNotification'
import { getConnector } from '@/connectors/cloud/serverConnector'
import {
  getIsAdmin,
  getProfile,
  getUser
} from '@/connectors/cloud/serverSession'
import { getServerTranslations } from '@/lib/i18n/server'
import { UserRole } from '@/types'
import {
  knownUserAdminErrorKey,
  UserAdminAction,
  UserAdminDatabaseError,
  userAdminErrorKey
} from '@/utils/userAdminErrors'

// Called by the login page after a password sign-in or a sign-up that returns a
// session (Supabase "Confirm email" off): those never pass through
// /auth/callback, so this is where the administrators hear about the account.
// Does nothing for active accounts; never fails the sign-in.
export async function notifyAdminIfAccountPending(): Promise<void> {
  try {
    const [user, profile] = await Promise.all([getUser(), getProfile()])
    await notifyAdminIfPending(user, profile)
  } catch (error) {
    console.error('Cannot notify administrators of a pending account:', error)
  }
}

// Same minimum as public.admin_create_user in docs/schema.sql.
const MIN_PASSWORD_LENGTH = 8

type UserAdminResult = { error?: string; success?: boolean }

type Translate = Awaited<ReturnType<typeof getServerTranslations>>['t']

// The database functions check public.is_admin() too; this check stops a
// non-admin before any call reaches the database.
async function checkAdmin() {
  const [isAdmin, { t }] = await Promise.all([
    getIsAdmin(),
    getServerTranslations()
  ])
  return { isAdmin, t }
}

// Runs one account change of the data source; `null` when it has no accounts.
async function change(
  run: (accounts: Accounts) => Promise<void>
): Promise<{ error: UserAdminDatabaseError | null } | null> {
  const { accounts } = await getConnector()
  if (!accounts) return null
  try {
    await run(accounts)
    return { error: null }
  } catch (error) {
    return { error: error as UserAdminDatabaseError }
  }
}

function failure(
  t: Translate,
  action: UserAdminAction,
  error: UserAdminDatabaseError,
  logMessage: string
): UserAdminResult {
  if (!knownUserAdminErrorKey(error)) {
    console.error(logMessage, error)
  }
  return { error: t(userAdminErrorKey(action, error)) }
}

export async function changeUserRole(
  userId: string,
  newRole: UserRole
): Promise<UserAdminResult> {
  const { isAdmin, t } = await checkAdmin()
  if (!isAdmin) return { error: t('userAdminAccessDenied') }

  const done = await change((accounts) => accounts.setRole(userId, newRole))
  if (!done) return { error: t('userAdminAccessDenied') }
  const { error } = done

  if (error) {
    return failure(t, 'role', error, 'Failed to change user role:')
  }

  revalidatePath('/dashboard/users')
  return { success: true }
}

export async function deleteUser(userId: string): Promise<UserAdminResult> {
  const { isAdmin, t } = await checkAdmin()
  if (!isAdmin) return { error: t('userAdminAccessDenied') }

  const done = await change((accounts) => accounts.remove(userId))
  if (!done) return { error: t('userAdminAccessDenied') }
  const { error } = done

  if (error) {
    return failure(t, 'delete', error, 'Failed to delete user:')
  }

  revalidatePath('/dashboard/users')
  return { success: true }
}

export async function adminCreateUser(
  formData: FormData
): Promise<UserAdminResult> {
  const { isAdmin, t } = await checkAdmin()
  if (!isAdmin) return { error: t('userAdminAccessDenied') }

  const email = formData.get('email')?.toString()
  const password = formData.get('password')?.toString()
  const role = formData.get('role')?.toString() || 'member'

  if (role !== 'admin' && role !== 'editor' && role !== 'member') {
    return { error: t('invalidUserRole') }
  }

  const isActiveStr = formData.get('is_active')?.toString()
  const isActive = isActiveStr === 'false' ? false : true

  if (!email || !password) {
    return { error: t('emailPasswordRequired') }
  }

  if (password.length < MIN_PASSWORD_LENGTH) {
    return { error: t('userAdminPasswordTooShort') }
  }

  const done = await change((accounts) =>
    accounts.create({ email, password, role, active: isActive })
  )
  if (!done) return { error: t('userAdminAccessDenied') }
  const { error } = done

  if (error) {
    return failure(t, 'create', error, 'Failed to create user:')
  }

  revalidatePath('/dashboard/users')
  return { success: true }
}

export async function toggleUserStatus(
  userId: string,
  newStatus: boolean
): Promise<UserAdminResult> {
  const { isAdmin, t } = await checkAdmin()
  if (!isAdmin) return { error: t('userAdminAccessDenied') }

  const done = await change((accounts) => accounts.setActive(userId, newStatus))
  if (!done) return { error: t('userAdminAccessDenied') }
  const { error } = done

  if (error) {
    return failure(t, 'status', error, 'Failed to change user status:')
  }

  revalidatePath('/dashboard/users')
  return { success: true }
}
