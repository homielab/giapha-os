import { describe, expect, mock, spyOn, test } from 'bun:test'

import type { Accounts } from '@/connectors'

import {
  createAccount,
  removeAccount,
  setAccountActive,
  setAccountRole,
  setGuestAccount
} from './index'

// The administrator's half of a data source's accounts; `failure` is what it rejects with.
function stubAccounts(
  failure?: { code?: string; message: string },
  existing: string[] = []
) {
  const answer = async () => {
    if (failure) throw failure
  }
  const calls = {
    list: mock(async () => {
      if (failure) throw failure
      return existing.map((email) => ({ email }))
    }),
    create: mock(answer),
    setRole: mock(answer),
    setActive: mock(answer),
    remove: mock(answer),
    setGuest: mock(answer)
  }
  return { accounts: calls as unknown as Accounts, calls }
}

const form = { email: 'new@example.com', password: 'secret-password' }

describe('account changes', () => {
  test('pass what was asked to the data source', async () => {
    const { accounts, calls } = stubAccounts()

    expect(await setAccountRole(accounts, 'user-1', 'editor')).toEqual({
      error: null
    })
    expect(calls.setRole).toHaveBeenCalledWith('user-1', 'editor')

    expect(await setAccountActive(accounts, 'user-1', false)).toEqual({
      error: null
    })
    expect(calls.setActive).toHaveBeenCalledWith('user-1', false)

    expect(await removeAccount(accounts, 'user-1')).toEqual({ error: null })
    expect(calls.remove).toHaveBeenCalledWith('user-1')

    expect(await createAccount(accounts, { ...form, active: true })).toEqual({
      error: null
    })
    expect(calls.create).toHaveBeenCalledWith({
      ...form,
      role: 'member',
      active: true
    })
  })

  test('a username becomes an internal address; a bad one is refused with a suggestion', async () => {
    const { accounts, calls } = stubAccounts()
    expect(
      await createAccount(accounts, { ...form, email: 'BacTu', active: true })
    ).toEqual({ error: null })
    expect(calls.create).toHaveBeenCalledWith({
      email: 'bactu@username.invalid',
      password: form.password,
      role: 'member',
      active: true
    })
    expect(
      await createAccount(accounts, { ...form, email: 'bác Tú', active: true })
    ).toEqual({ error: 'usernameInvalidTry', suggestion: 'bactu' })
  })

  test('a malformed e-mail is refused and no account is made', async () => {
    const { accounts, calls } = stubAccounts()
    for (const email of [
      '@',
      'lan@',
      '@gmail.com',
      'bác tú@gmail.com',
      'a@b'
    ]) {
      expect(
        await createAccount(accounts, { ...form, email, active: true })
      ).toEqual({ error: 'accountEmailInvalid' })
    }
    expect(calls.create).not.toHaveBeenCalled()
  })

  test('a taken username says so, a taken e-mail as before', async () => {
    const { accounts } = stubAccounts({ code: '23505', message: 'duplicate' })
    expect(
      await createAccount(accounts, { ...form, email: 'bactu', active: true })
    ).toEqual({ error: 'usernameTaken' })
    expect(await createAccount(accounts, { ...form, active: true })).toEqual({
      error: 'userAdminEmailTaken'
    })
  })

  test('an account that exists in other capitals is not created again', async () => {
    const { accounts, calls } = stubAccounts(undefined, [
      'Lan@Example.com',
      'BacTu@username.invalid'
    ])
    expect(
      await createAccount(accounts, {
        ...form,
        email: 'lan@example.com',
        active: true
      })
    ).toEqual({ error: 'userAdminEmailTaken' })
    expect(
      await createAccount(accounts, { ...form, email: 'bactu', active: true })
    ).toEqual({ error: 'usernameTaken' })
    expect(calls.create).not.toHaveBeenCalled()
  })

  test('answer access denied on a data source without accounts', async () => {
    const denied = { error: 'userAdminAccessDenied' as const }
    expect(await setAccountRole(null, 'user-1', 'editor')).toEqual(denied)
    expect(await setAccountActive(null, 'user-1', true)).toEqual(denied)
    expect(await removeAccount(null, 'user-1')).toEqual(denied)
    expect(await createAccount(null, { ...form, active: true })).toEqual(denied)
  })

  test("show the data source's refusal of a non-administrator", async () => {
    const { accounts } = stubAccounts({
      code: 'P0001',
      message: 'Access denied.'
    })
    const denied = { error: 'userAdminAccessDenied' as const }
    expect(await setAccountRole(accounts, 'user-1', 'admin')).toEqual(denied)
    expect(await setAccountActive(accounts, 'user-1', true)).toEqual(denied)
    expect(await removeAccount(accounts, 'user-1')).toEqual(denied)
    expect(await createAccount(accounts, { ...form, active: true })).toEqual(
      denied
    )
  })

  test('name the last administrator rule instead of the raw error', async () => {
    const { accounts } = stubAccounts({
      code: 'P0001',
      message: 'Cannot remove the last active administrator.'
    })
    expect(await setAccountRole(accounts, 'admin-1', 'member')).toEqual({
      error: 'userAdminLastAdminRole'
    })
  })

  test('log an unknown failure and show the message of the action', async () => {
    const { accounts } = stubAccounts({
      code: 'XX000',
      message: 'connection reset'
    })
    const logged = spyOn(console, 'error').mockImplementation(() => {})
    try {
      expect(await removeAccount(accounts, 'user-1')).toEqual({
        error: 'adminUnknownDeleteError'
      })
      expect(logged).toHaveBeenCalledTimes(1)
    } finally {
      logged.mockRestore()
    }
  })
})

describe('createAccount', () => {
  test('refuses a password under the minimum before the data source', async () => {
    const { accounts, calls } = stubAccounts()
    expect(
      await createAccount(accounts, {
        ...form,
        password: '1234567',
        active: true
      })
    ).toEqual({ error: 'userAdminPasswordTooShort' })
    expect(calls.create).not.toHaveBeenCalled()

    expect(
      await createAccount(accounts, {
        ...form,
        password: '12345678',
        active: true
      })
    ).toEqual({ error: null })
    expect(calls.create).toHaveBeenCalledTimes(1)
  })

  test('refuses a missing email or password and an unknown role', async () => {
    const { accounts, calls } = stubAccounts()
    expect(
      await createAccount(accounts, { ...form, email: '', active: true })
    ).toEqual({ error: 'emailPasswordRequired' })
    expect(
      await createAccount(accounts, { ...form, password: null, active: true })
    ).toEqual({ error: 'emailPasswordRequired' })
    expect(
      await createAccount(accounts, { ...form, role: 'owner', active: true })
    ).toEqual({ error: 'invalidUserRole' })
    expect(calls.create).not.toHaveBeenCalled()
  })
})

describe('the guest account', () => {
  test('on needs a password of the minimum length, off needs none', async () => {
    const { accounts, calls } = stubAccounts()

    expect(await setGuestAccount(accounts, true, 'short')).toEqual({
      error: 'userAdminPasswordTooShort'
    })
    expect(await setGuestAccount(accounts, true, null)).toEqual({
      error: 'userAdminPasswordTooShort'
    })
    expect(calls.setGuest).not.toHaveBeenCalled()

    expect(await setGuestAccount(accounts, true, 'long-enough')).toEqual({
      error: null
    })
    expect(calls.setGuest).toHaveBeenLastCalledWith(true, 'long-enough')

    // A password left in the field is not sent along when turning it off.
    expect(await setGuestAccount(accounts, false, 'long-enough')).toEqual({
      error: null
    })
    expect(calls.setGuest).toHaveBeenLastCalledWith(false, undefined)
  })

  test('a refusal is the message to show', async () => {
    const taken = stubAccounts({ message: 'The guest username is taken.' })
    expect(await setGuestAccount(taken.accounts, true, 'long-enough')).toEqual({
      error: 'guestUsernameTaken'
    })

    const denied = stubAccounts({ message: 'Access denied.' })
    expect(await setGuestAccount(denied.accounts, false)).toEqual({
      error: 'userAdminAccessDenied'
    })

    const error = spyOn(console, 'error').mockImplementation(() => {})
    try {
      const broken = stubAccounts({ message: 'boom' })
      expect(await setGuestAccount(broken.accounts, false)).toEqual({
        error: 'guestUnknownError'
      })
    } finally {
      error.mockRestore()
    }

    expect(await setGuestAccount(null, false)).toEqual({
      error: 'userAdminAccessDenied'
    })
  })
})
