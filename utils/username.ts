import type { TranslationKey } from '@/lib/i18n/messages'

/**
 * Accounts are e-mail addresses to the sign-in service. A relative without an
 * e-mail gets a username, kept as `<username>@username.invalid`: `.invalid` is
 * a reserved top-level domain (RFC 2606), so the address can never get mail.
 */
export const USERNAME_DOMAIN = 'username.invalid'

const SUFFIX = `@${USERNAME_DOMAIN}`
const USERNAME = /^[a-z0-9._-]{3,30}$/
// One "@", something before it, a domain with a dot after it, no spaces.
const EMAIL = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/

/** True for an account made from a username, which has no mailbox. */
export function isUsernameAccount(email: string): boolean {
  return email.toLowerCase().endsWith(SUFFIX)
}

/** What to show for an account: the username alone, or the e-mail as it is. */
export function accountName(email: string): string {
  return isUsernameAccount(email) ? email.slice(0, -SUFFIX.length) : email
}

/** The address to sign in with, from what was typed: a username or an e-mail. */
export function toAccountEmail(typed: string): string {
  const name = typed.trim().toLowerCase()
  return !name || name.includes('@') ? name : name + SUFFIX
}

/** "bác Tú" → "bactu": the nearest allowed username, or '' when there is none. */
export function suggestUsername(typed: string): string {
  const plain = typed
    .toLowerCase()
    .replace(/đ/g, 'd')
    .normalize('NFD')
    .replace(/[^a-z0-9._-]/g, '')
    .slice(0, 30)
  return USERNAME.test(plain) ? plain : ''
}

const NAME_ERRORS: readonly string[] = [
  'accountEmailInvalid',
  'usernameInvalid',
  'usernameInvalidTry',
  'usernameTaken',
  'userAdminEmailTaken'
]

/** True for a refusal that is about the username or e-mail typed. */
export function isAccountNameError(error: string): boolean {
  return NAME_ERRORS.includes(error)
}

export type NewAccountName =
  { email: string } | { error: TranslationKey; suggestion?: string }

/**
 * The address of a new account from what the administrator typed. A username is
 * 3 to 30 of a-z, 0-9, dot, dash and underscore; capitals are lowered, anything
 * else is refused with the nearest allowed name. An e-mail must have the shape
 * of one; whether its mailbox exists is not checked.
 */
export function newAccountName(typed: string): NewAccountName {
  const name = typed.trim().toLowerCase()
  const username = !name.includes('@')
    ? name
    : isUsernameAccount(name)
      ? accountName(name)
      : null
  if (username === null) {
    return EMAIL.test(name) ? { email: name } : { error: 'accountEmailInvalid' }
  }
  if (USERNAME.test(username)) return { email: username + SUFFIX }
  const suggestion = suggestUsername(username)
  return suggestion && suggestion !== username
    ? { error: 'usernameInvalidTry', suggestion }
    : { error: 'usernameInvalid' }
}

/** Only the addresses that can get mail. */
export function mailable(emails: string[]): string[] {
  return emails.filter((email) => !isUsernameAccount(email))
}
