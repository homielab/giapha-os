import { describe, expect, mock, spyOn, test } from 'bun:test'

import type { Accounts } from '@/connectors'
import { messages } from '@/lib/i18n/messages'
import { browserPage } from '@/utils/testing/browserPage'

const page = browserPage()
const dict = messages.vi

const openAndFill = async (
  accounts: Accounts,
  email = 'lan@example.com',
  password = 'secret-password'
) => {
  const { default: AdminUserList } =
    await import('@/components/admin/AdminUserList')
  await page.render(
    <AdminUserList accounts={accounts} initialUsers={[]} currentUserId='u1' />
  )
  await page.clickButton(dict.adminAddUser)
  const emailField = document.querySelector<HTMLInputElement>('[name=email]')!
  const passwordField =
    document.querySelector<HTMLInputElement>('[name=password]')!
  await page.type(emailField, email)
  await page.type(passwordField, password)
  return { emailField, passwordField }
}

const submitForm = () =>
  page.run(() => document.querySelector('form')!.requestSubmit())

const textOutsideDialog = () => {
  const clone = document.body.cloneNode(true) as HTMLElement
  clone.querySelector('[role=dialog]')?.remove()
  return clone.textContent ?? ''
}

describe('adding a user', () => {
  test('shows a refusal inside the open dialog, not behind it', async () => {
    const accounts = {
      list: mock(async () => []),
      create: mock(async () => {
        throw { code: 'permission', message: '' }
      })
    } as unknown as Accounts
    const { emailField, passwordField } = await openAndFill(accounts)

    await submitForm()

    const alert = document.querySelector('[role=dialog] [role=alert]')
    expect(alert?.textContent).toContain(dict.userAdminAccessDenied)
    expect(page.dialogs()).toHaveLength(1)
    expect(emailField.value).toBe('lan@example.com')
    expect(passwordField.value).toBe('secret-password')
    expect(textOutsideDialog()).not.toContain(dict.userAdminAccessDenied)
  })

  test('shows an unexpected failure inside the open dialog, not behind it', async () => {
    const logged = spyOn(console, 'error').mockImplementation(() => {})
    try {
      const accounts = {
        list: mock(async () => []),
        create: mock(async () => {
          throw new Error('offline')
        })
      } as unknown as Accounts
      const { emailField, passwordField } = await openAndFill(accounts)

      await submitForm()

      const alert = document.querySelector('[role=dialog] [role=alert]')
      expect(alert?.textContent).toContain(dict.adminUnknownCreateError)
      expect(page.dialogs()).toHaveLength(1)
      expect(emailField.value).toBe('lan@example.com')
      expect(passwordField.value).toBe('secret-password')
      expect(textOutsideDialog()).not.toContain(dict.adminUnknownCreateError)
    } finally {
      logged.mockRestore()
    }
  })

  test('mounts a fresh alert when the same refusal comes twice', async () => {
    let calls = 0
    let rejectSecond!: (error: unknown) => void
    const accounts = {
      list: mock(async () => []),
      create: mock(() => {
        calls++
        if (calls === 1) {
          return Promise.reject({ code: 'permission', message: '' })
        }
        return new Promise<never>((_, reject) => {
          rejectSecond = reject
        })
      })
    } as unknown as Accounts
    await openAndFill(accounts)

    await submitForm()
    const first = document.querySelector('[role=dialog] [role=alert]')
    expect(first?.textContent).toContain(dict.userAdminAccessDenied)

    await submitForm()
    expect(document.querySelector('[role=dialog] [role=alert]')).toBeNull()

    await page.run(() => rejectSecond({ code: 'permission', message: '' }))
    const second = document.querySelector('[role=dialog] [role=alert]')
    expect(second?.textContent).toContain(dict.userAdminAccessDenied)
    expect(second).not.toBe(first)
  })

  test('points out an e-mail already in use under its field and focuses it', async () => {
    const create = mock(async () => {})
    const accounts = {
      list: mock(async () => [{ email: 'lan@example.com' }]),
      create
    } as unknown as Accounts
    const { emailField, passwordField } = await openAndFill(accounts)
    passwordField.focus()

    await submitForm()

    expect(emailField.getAttribute('aria-invalid')).toBe('true')
    expect(page.dialogs()[0]?.textContent).toContain(dict.userAdminEmailTaken)
    expect(document.querySelector('[role=dialog] .vui-alert')).toBeNull()
    expect(create).not.toHaveBeenCalled()
    expect(await page.until(() => document.activeElement === emailField)).toBe(
      true
    )
  })

  test('clears the error when the dialog is closed and opened again', async () => {
    const accounts = {
      list: mock(async () => []),
      create: mock(async () => {
        throw { code: 'permission', message: '' }
      })
    } as unknown as Accounts
    await openAndFill(accounts)

    await submitForm()
    expect(
      document.querySelector('[role=dialog] [role=alert]')?.textContent
    ).toContain(dict.userAdminAccessDenied)

    await page.clickButton(dict.adminCancel)
    await page.clickButton(dict.discardChanges)
    await page.clickButton(dict.adminAddUser)

    expect(page.dialogs()).toHaveLength(1)
    expect(document.querySelector('[role=dialog] [role=alert]')).toBeNull()
  })
})
