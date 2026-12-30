import type { TranslationKey } from '@/lib/i18n/messages'

type AuthErrorLike = { code?: string | null; message?: string | null }

const BY_CODE: Record<string, TranslationKey> = {
  invalid_credentials: 'authInvalidCredentials',
  email_not_confirmed: 'authEmailNotConfirmed',
  user_banned: 'authAccountOff',
  user_already_exists: 'authUserExists',
  email_exists: 'authUserExists',
  weak_password: 'authWeakPassword',
  over_request_rate_limit: 'authRateLimited',
  over_email_send_rate_limit: 'authRateLimited',
  email_address_invalid: 'authEmailInvalid'
}

// Older Supabase servers send no code, only these messages.
const BY_MESSAGE: [RegExp, TranslationKey][] = [
  [/invalid login credentials/i, 'authInvalidCredentials'],
  [/email not confirmed/i, 'authEmailNotConfirmed'],
  [/user is banned/i, 'authAccountOff'],
  [/user already registered/i, 'authUserExists'],
  [/rate limit/i, 'authRateLimited']
]

/**
 * What to tell someone the sign-in sent back to the login page, from the page's
 * query string: a Google or Facebook sign-in that was cancelled or failed, or a
 * confirmation link already used or expired. Only the known code gets a message,
 * and never the text of the address itself.
 */
export function loginNoticeKey(search: string): TranslationKey | null {
  return new URLSearchParams(search).get('error') === 'auth_callback_failed'
    ? 'authCallbackFailed'
    : null
}

/**
 * The same message for the login page, shown only until the person tries
 * again (a sign-in, a sign-up, or the switch between the two).
 */
export function arrivalNoticeKey(
  search: string,
  attempted: boolean
): TranslationKey | null {
  return attempted ? null : loginNoticeKey(search)
}

/**
 * Message key for a Supabase sign-in or sign-up error. Unknown errors get a
 * generic message so users never see the server's raw English text.
 */
export function authErrorKey(error: AuthErrorLike): TranslationKey {
  if (error.code && BY_CODE[error.code]) return BY_CODE[error.code]
  const message = error.message ?? ''
  for (const [pattern, key] of BY_MESSAGE) {
    if (pattern.test(message)) return key
  }
  return 'unexpectedError'
}
