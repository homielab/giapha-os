import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'

import EventsView from '@/components/events/EventsView'
import { openSqlite, type TestConnector } from '@/connectors/testing/sqlite'
import { AppConfigProvider } from '@/lib/data/AppConfigProvider'
import { ConnectorProvider } from '@/lib/data/ConnectorProvider'
import { interpolate } from '@/lib/i18n/interpolate'
import { messages } from '@/lib/i18n/messages'
import { I18nContext } from '@/lib/i18n/useI18n'

let db: TestConnector
beforeEach(async () => {
  db = await openSqlite()
})
afterEach(() => db.close())

const page = (
  <I18nContext.Provider
    value={{
      locale: 'vi',
      messages: messages.vi,
      setLocale: () => {},
      t: (key, values) => interpolate(messages.vi[key], values)
    }}>
    <AppConfigProvider
      value={{
        siteName: 'Họ Vạn',
        shortName: 'Vạn',
        locale: 'vi',
        upgradePage: true,
        backupReminder: false,
        treesPage: false,
        useAppPage: true,
        session: { userId: 'u1', isAdmin: false, isEditor: false }
      }}>
      <EventsView />
    </AppConfigProvider>
  </I18nContext.Provider>
)

describe('EventsView', () => {
  test('the page served before any data shows the loading state, not an empty list', () => {
    const html = renderToStaticMarkup(
      <ConnectorProvider connector={db}>{page}</ConnectorProvider>
    )
    expect(html).toContain('role="status"')
    expect(html).not.toContain(messages.vi.noEvents)
  })

  test('it needs a data source above it', () => {
    const logged = console.error
    console.error = () => {}
    try {
      expect(() => renderToStaticMarkup(page)).toThrow('ConnectorProvider')
    } finally {
      console.error = logged
    }
  })
})
