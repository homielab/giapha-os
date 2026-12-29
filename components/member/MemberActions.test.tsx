import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import { renderToStaticMarkup } from 'react-dom/server'

import MemberActions from '@/components/member/MemberActions'
import { openSqlite, type TestConnector } from '@/connectors/testing/sqlite'
import { ConnectorProvider } from '@/lib/data/ConnectorProvider'
import { interpolate } from '@/lib/i18n/interpolate'
import { messages } from '@/lib/i18n/messages'
import { I18nContext } from '@/lib/i18n/useI18n'

let db: TestConnector
beforeEach(async () => {
  db = await openSqlite()
})
afterEach(() => db.close())

const dict = messages.vi
const router = {} as NonNullable<React.ContextType<typeof AppRouterContext>>

function render(canEdit: boolean) {
  return renderToStaticMarkup(
    <AppRouterContext.Provider value={router}>
      <I18nContext.Provider
        value={{
          locale: 'vi',
          messages: dict,
          setLocale: () => {},
          t: (key, values) => interpolate(dict[key], values)
        }}>
        <ConnectorProvider connector={db}>
          <MemberActions memberId='p' canEdit={canEdit} printTitle='p' />
        </ConnectorProvider>
      </I18nContext.Provider>
    </AppRouterContext.Provider>
  )
}

describe('MemberActions', () => {
  test('without the right to edit: view on tree and print, no menu', () => {
    const html = render(false)
    expect(html).toContain(dict.viewOnTree)
    expect(html).toContain(dict.printProfile)
    expect(html).not.toContain(dict.deleteProfile)
    expect(html).not.toContain(dict.editMember)
    expect(html).not.toContain(dict.moreActions)
  })
})
