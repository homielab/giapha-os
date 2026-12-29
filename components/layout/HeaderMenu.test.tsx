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
  email: string | null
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
              <HeaderMenu />
            </UserProvider>
          </ConnectorProvider>
        </AppConfigProvider>
      </I18nContext.Provider>
    </AppRouterContext.Provider>
  )
}

describe('HeaderMenu with accounts', () => {
  test('the button is named after the account and shows its initial', () => {
    for (const locale of LOCALES) {
      const html = render(locale, WEB_FEATURES, EMAIL)
      expect(html).toContain(`aria-label="${messages[locale].account}"`)
      expect(html).toContain('vui-avatar')
      expect(html).toContain(`>${EMAIL.charAt(0).toUpperCase()}<`)
      expect(render(locale, WEB_FEATURES, null)).toContain(PERSON_ICON)
    }
  })
})

describe('HeaderMenu without accounts', () => {
  test('the button is a plain menu button', () => {
    for (const locale of LOCALES) {
      const html = render(locale, LOCAL_APP_FEATURES, null)
      expect(html).toContain(`aria-label="${messages[locale].menu}"`)
      expect(html).not.toContain(messages[locale].account)
      expect(html).not.toContain('vui-avatar')
      expect(html).not.toContain(PERSON_ICON)
    }
  })
})
