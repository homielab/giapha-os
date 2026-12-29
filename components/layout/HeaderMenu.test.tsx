import { CircleUserIcon } from '@homielab/vui-react/icons'
import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import { renderToStaticMarkup } from 'react-dom/server'

import HeaderMenu from '@/components/layout/HeaderMenu'
import { UserProvider } from '@/components/layout/UserProvider'
import { openSqlite, type TestConnector } from '@/connectors/testing/sqlite'
import type { Profile } from '@/core/types'
import { AppConfigProvider } from '@/lib/data/AppConfigProvider'
import {
  LOCAL_APP_FEATURES,
  WEB_FEATURES,
  type AppFeatures
} from '@/lib/data/appFeatures'
import { ConnectorProvider } from '@/lib/data/ConnectorProvider'
import { interpolate } from '@/lib/i18n/interpolate'
import { messages } from '@/lib/i18n/messages'
import { I18nContext } from '@/lib/i18n/useI18n'

let db: TestConnector
beforeEach(async () => {
  db = await openSqlite()
})
afterEach(() => db.close())

const EMAIL = 'van@example.com'
const PERSON_ICON = renderToStaticMarkup(<CircleUserIcon />).match(
  /<path.*<\/path>/
)![0]
const LOCALES = ['vi', 'en'] as const
const router = {} as NonNullable<React.ContextType<typeof AppRouterContext>>
const admin = { role: 'admin', is_active: true } as Profile

function render(
  locale: (typeof LOCALES)[number],
  features: AppFeatures,
  email: string | null,
  open: boolean,
  placement?: 'header' | 'bar'
) {
  const dict = messages[locale]
  const connector = features.accounts
    ? { ...db, accounts: {} as TestConnector['accounts'] }
    : db
  return renderToStaticMarkup(
    <AppRouterContext.Provider value={router}>
      <I18nContext.Provider
        value={{
          locale,
          messages: dict,
          setLocale: () => {},
          t: (key, values) => interpolate(dict[key], values)
        }}>
        <AppConfigProvider
          value={{
            siteName: 'Họ Vạn',
            shortName: 'Vạn',
            locale,
            ...features,
            session: { userId: 'u1', isAdmin: true, isEditor: true }
          }}>
          <ConnectorProvider connector={connector}>
            <UserProvider user={{ id: 'u1', email }} profile={admin}>
              <HeaderMenu defaultOpen={open} placement={placement} />
            </UserProvider>
          </ConnectorProvider>
        </AppConfigProvider>
      </I18nContext.Provider>
    </AppRouterContext.Provider>
  )
}

/** The panel's children start right after its opening tag, which carries the menu's id. */
const panelStart = (html: string) =>
  html.slice(html.indexOf('>', html.indexOf('vui-menu ')) + 1)

describe('HeaderMenu with accounts', () => {
  test('the button is named after the account and shows its initial', () => {
    for (const locale of LOCALES) {
      const html = render(locale, WEB_FEATURES, EMAIL, false)
      expect(html).toContain(`aria-label="${messages[locale].account}"`)
      expect(html).toContain('vui-avatar')
      expect(html).toContain(`>${EMAIL.charAt(0).toUpperCase()}<`)
      expect(render(locale, WEB_FEATURES, null, false)).toContain(PERSON_ICON)
    }
  })

  test('the open menu starts with the account heading and the e-mail', () => {
    for (const locale of LOCALES) {
      const panel = panelStart(render(locale, WEB_FEATURES, EMAIL, true))
      expect(panel).toContain(`>${messages[locale].account}<`)
      expect(panel).toContain(`>${EMAIL}<`)
      expect(panel).toContain(messages[locale].admin)
    }
  })
})

describe('HeaderMenu without accounts', () => {
  test('the button is a plain menu button', () => {
    for (const locale of LOCALES) {
      const html = render(locale, LOCAL_APP_FEATURES, null, false)
      expect(html).toContain(`aria-label="${messages[locale].menu}"`)
      expect(html).not.toContain(messages[locale].account)
      expect(html).not.toContain('vui-avatar')
      expect(html).not.toContain(PERSON_ICON)
    }
  })

  test('the open menu has no account block and keeps the rest', () => {
    for (const locale of LOCALES) {
      const withAccounts = panelStart(render(locale, WEB_FEATURES, EMAIL, true))
      const panel = panelStart(render(locale, LOCAL_APP_FEATURES, null, true))
      expect(panel).not.toContain(`>${messages[locale].account}<`)
      // What was second, the phones' language and theme row, now comes first.
      const firstTag = (html: string, from = 0) =>
        html.slice(from, html.indexOf('>', from) + 1)
      const accountBlock = firstTag(withAccounts)
      const secondRow = firstTag(
        withAccounts,
        withAccounts.indexOf('</div>') + '</div>'.length
      )
      expect(firstTag(panel)).toBe(secondRow)
      expect(firstTag(panel)).not.toBe(accountBlock)
      expect(panel).toContain(messages[locale].admin)
      expect(panel).toContain(messages[locale].about)
      expect(panel).toContain(messages[locale].myTreesTitle)
    }
  })
})

describe('HeaderMenu in the bottom bar', () => {
  test('opens upwards with the bar label and keeps admin, sign out and local trees', () => {
    for (const locale of LOCALES) {
      const webHtml = render(locale, WEB_FEATURES, EMAIL, true, 'bar')
      expect(webHtml).toContain(messages[locale].navMore)
      expect(webHtml).toContain('bottom-full')
      expect(webHtml).toContain('href="/dashboard/data"')
      expect(webHtml).toContain(messages[locale].logout)

      const localHtml = render(locale, LOCAL_APP_FEATURES, null, true, 'bar')
      expect(localHtml).toContain(messages[locale].navMore)
      expect(localHtml).toContain('bottom-full')
      expect(localHtml).toContain('href="/trees"')
      expect(localHtml).not.toContain(messages[locale].logout)
    }
  })
})
