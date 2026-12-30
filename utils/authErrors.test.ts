import { describe, expect, test } from 'bun:test'

import { translate } from '@/lib/i18n/messages'

import { arrivalNoticeKey, authErrorKey, loginNoticeKey } from './authErrors'

describe('authErrorKey', () => {
  test('maps Supabase error codes', () => {
    expect(authErrorKey({ code: 'invalid_credentials' })).toBe(
      'authInvalidCredentials'
    )
    expect(authErrorKey({ code: 'email_not_confirmed' })).toBe(
      'authEmailNotConfirmed'
    )
    expect(authErrorKey({ code: 'user_already_exists' })).toBe('authUserExists')
    expect(authErrorKey({ code: 'weak_password' })).toBe('authWeakPassword')
    expect(authErrorKey({ code: 'over_request_rate_limit' })).toBe(
      'authRateLimited'
    )
    expect(authErrorKey({ code: 'email_address_invalid' })).toBe(
      'authEmailInvalid'
    )
  })

  test('falls back to known messages without a code', () => {
    expect(authErrorKey({ message: 'Invalid login credentials' })).toBe(
      'authInvalidCredentials'
    )
    expect(authErrorKey({ message: 'User already registered' })).toBe(
      'authUserExists'
    )
  })

  test('says a turned-off account is off, with or without a code', () => {
    const key = authErrorKey({ code: 'user_banned' })
    expect(key).toBe('authAccountOff')
    expect(authErrorKey({ message: 'User is banned' })).toBe(key)
    expect(translate('vi', key)).not.toBe(translate('en', key))
  })

  test('hides unknown server text', () => {
    expect(authErrorKey({ code: 'something_new', message: 'Boom' })).toBe(
      'unexpectedError'
    )
    expect(authErrorKey({})).toBe('unexpectedError')
  })

  test('has Vietnamese and English text', () => {
    const key = authErrorKey({ code: 'invalid_credentials' })
    expect(translate('vi', key)).toContain('mật khẩu')
    expect(translate('en', key)).toContain('password')
  })
})

describe('loginNoticeKey', () => {
  test('a sign-in that came back unfinished gets a message', () => {
    expect(loginNoticeKey('?error=auth_callback_failed')).toBe(
      'authCallbackFailed'
    )
    expect(
      loginNoticeKey('?next=%2Fdashboard&error=auth_callback_failed')
    ).toBe('authCallbackFailed')
  })

  test('nothing else does, whatever the address says', () => {
    expect(loginNoticeKey('')).toBeNull()
    expect(loginNoticeKey('?next=/dashboard/members')).toBeNull()
    expect(loginNoticeKey('?error=access_denied')).toBeNull()
    expect(loginNoticeKey('?error=<b>Call us</b>')).toBeNull()
    expect(loginNoticeKey('?error_description=auth_callback_failed')).toBeNull()
  })

  test('the message goes away with a new attempt', () => {
    const search = '?error=auth_callback_failed'
    expect(arrivalNoticeKey(search, false)).toBe(loginNoticeKey(search))
    expect(arrivalNoticeKey(search, true)).toBeNull()
    expect(arrivalNoticeKey('', false)).toBeNull()
  })

  test('the message exists in both languages', () => {
    expect(translate('vi', 'authCallbackFailed')).not.toBe(
      translate('en', 'authCallbackFailed')
    )
  })
})
