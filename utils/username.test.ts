import { describe, expect, test } from 'bun:test'

import {
  accountName,
  isAccountNameError,
  isUsernameAccount,
  mailable,
  newAccountName,
  suggestUsername,
  toAccountEmail,
  USERNAME_DOMAIN
} from '@/utils/username'

const at = (name: string) => `${name}@${USERNAME_DOMAIN}`

describe('username accounts', () => {
  test('the internal domain can never receive mail', () => {
    expect(USERNAME_DOMAIN.endsWith('.invalid')).toBe(true)
  })

  test('sign-in: a username gets the domain, an e-mail stays, case does not matter', () => {
    expect(toAccountEmail('bactu')).toBe(at('bactu'))
    expect(toAccountEmail('  BacTu ')).toBe(at('bactu'))
    expect(toAccountEmail('Lan@Example.com')).toBe('lan@example.com')
    expect(toAccountEmail('')).toBe('')
  })

  test('maps both ways', () => {
    expect(accountName(toAccountEmail('bac.tu_1-a'))).toBe('bac.tu_1-a')
    expect(accountName('lan@example.com')).toBe('lan@example.com')
    expect(isUsernameAccount(at('bactu'))).toBe(true)
    expect(isUsernameAccount('lan@example.com')).toBe(false)
  })

  test('a new account takes a username or an e-mail, in lower case', () => {
    expect(newAccountName('BacTu')).toEqual({ email: at('bactu') })
    expect(newAccountName(' Lan@Example.com ')).toEqual({
      email: 'lan@example.com'
    })
    expect(newAccountName(at('bactu'))).toEqual({ email: at('bactu') })
  })

  test('an e-mail keeps its shape: one @, a name before it, a domain with a dot', () => {
    for (const typed of [
      '@',
      'lan@',
      '@gmail.com',
      'bác tú@gmail.com',
      'a@b',
      'lan@@gmail.com',
      'lan@gmail.',
      'lan@.com',
      'lan@gmail..com'
    ]) {
      expect(newAccountName(typed)).toEqual({ error: 'accountEmailInvalid' })
    }
    for (const typed of [
      'lan@gmail.com',
      'Lan@Gmail.com',
      'a.b+c@mail.example.vn'
    ]) {
      expect(newAccountName(typed)).toEqual({ email: typed.toLowerCase() })
    }
    expect(newAccountName('lan')).toEqual({ email: at('lan') })
  })

  test('every refusal of a typed name is a name error', () => {
    for (const typed of ['lan@', 'ab', 'bác Tú']) {
      const result = newAccountName(typed)
      expect('error' in result && isAccountNameError(result.error)).toBe(true)
    }
    expect(isAccountNameError('userAdminEmailTaken')).toBe(true)
    expect(isAccountNameError('emailPasswordRequired')).toBe(false)
  })

  test('Vietnamese marks and spaces are refused with a suggestion', () => {
    expect(newAccountName('bác Tú')).toEqual({
      error: 'usernameInvalidTry',
      suggestion: 'bactu'
    })
    expect(newAccountName('Đỗ Thị Lan')).toEqual({
      error: 'usernameInvalidTry',
      suggestion: 'dothilan'
    })
    expect(newAccountName(at('bác tú'))).toEqual({
      error: 'usernameInvalidTry',
      suggestion: 'bactu'
    })
  })

  test('too short or too long has no suggestion to fall back on', () => {
    expect(newAccountName('ab')).toEqual({ error: 'usernameInvalid' })
    expect(newAccountName('ú')).toEqual({ error: 'usernameInvalid' })
    expect(suggestUsername('a'.repeat(40))).toBe('a'.repeat(30))
  })

  test('no mail goes to a username account', () => {
    expect(mailable(['lan@example.com', at('bactu'), at('BACTU')])).toEqual([
      'lan@example.com'
    ])
  })
})
