import { describe, expect, test } from 'bun:test'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import type { ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

import LoginPage from '@/app/login/page.cloud'
import { AccountField } from '@/components/auth/AuthFormParts'
import ConnectLogin from '@/components/sources/ConnectLogin'
import { messages } from '@/lib/i18n/messages'
import { I18nContext } from '@/lib/i18n/useI18n'

const router = {} as NonNullable<React.ContextType<typeof AppRouterContext>>

const render = (form: ReactNode) =>
  renderToStaticMarkup(
    <AppRouterContext.Provider value={router}>
      <I18nContext.Provider
        value={{
          locale: 'vi',
          messages: messages.vi,
          setLocale: () => {},
          t: (key) => messages.vi[key]
        }}>
        {form}
      </I18nContext.Provider>
    </AppRouterContext.Provider>
  )

/** The attributes of the field a person types their account in. */
function accountField(html: string) {
  const input = html.match(/<input[^>]*id="email-address"[^>]*>/)?.[0] ?? ''
  const attribute = (name: string) =>
    input.match(new RegExp(` ${name}="([^"]*)"`))?.[1]
  return { type: attribute('type'), autoComplete: attribute('autoComplete') }
}

// A username has no "@": a field of type "email" would refuse it in the browser, and
// only "username" lets a password manager fill it.
const TAKES_A_USERNAME = { type: 'text', autoComplete: 'username' }

describe('the account field of the sign-in forms', () => {
  test('the login page takes a username or an e-mail', () => {
    expect(accountField(render(<LoginPage />))).toEqual(TAKES_A_USERNAME)
  })

  test("the app's sign-in to a family's site takes a username or an e-mail", () => {
    const source = {
      id: 'cloud-1',
      site: 'https://tree.example.com',
      name: 'Tree',
      supabaseUrl: 'https://db.example.com',
      publishableKey: 'key'
    }
    expect(accountField(render(<ConnectLogin source={source} />))).toEqual(
      TAKES_A_USERNAME
    )
  })

  test('signing up by oneself asks for an e-mail', () => {
    const html = render(
      <AccountField isLogin={false} value='' onChange={() => {}} />
    )
    expect(accountField(html)).toEqual({ type: 'email', autoComplete: 'email' })
  })
})
