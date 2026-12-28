import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import type { ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

import FamilyView from '@/components/family/FamilyView'
import DashboardHome from '@/components/home/DashboardHome'
import KinshipView from '@/components/kinship/KinshipView'
import LineageBookLoader from '@/components/lineage/LineageBookLoader'
import FamilyStatsView from '@/components/stats/FamilyStatsView'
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

const page = (view: ReactNode) => (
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
        session: { userId: 'u1', isAdmin: true, isEditor: true }
      }}>
      {view}
    </AppConfigProvider>
  </I18nContext.Provider>
)

// Views that read the family through the connector of the provider above them.
const views: [string, ReactNode][] = [
  ['statistics', <FamilyStatsView key='stats' />],
  ['kinship', <KinshipView key='kinship' />],
  ['family book', <LineageBookLoader key='book' />],
  ['family introduction', <FamilyView key='family' />],
  ['home', <DashboardHome key='home' />]
]

describe('views loaded in the browser', () => {
  test.each(views)(
    '%s: the page served before any data shows the loading state',
    (_name, view) => {
      const html = renderToStaticMarkup(
        <ConnectorProvider connector={db}>{page(view)}</ConnectorProvider>
      )
      expect(html).toContain('role="status"')
    }
  )

  test.each(views)('%s needs a data source above it', (_name, view) => {
    const logged = console.error
    console.error = () => {}
    try {
      expect(() => renderToStaticMarkup(page(view))).toThrow(
        'ConnectorProvider'
      )
    } finally {
      console.error = logged
    }
  })
})
