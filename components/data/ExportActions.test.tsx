import { expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'

import ExportActions from '@/components/data/ExportActions'
import { interpolate } from '@/lib/i18n/interpolate'
import { messages } from '@/lib/i18n/messages'
import { I18nContext } from '@/lib/i18n/useI18n'

const noop = () => {}
const dict = messages.vi

test('when the people cannot be read, the message can take the focus the picker had', () => {
  const html = renderToStaticMarkup(
    <I18nContext.Provider
      value={{
        locale: 'vi',
        messages: dict,
        setLocale: noop,
        t: (key, values) => interpolate(dict[key], values)
      }}>
      <ExportActions
        isExporting={false}
        onExport={noop}
        persons={[]}
        personsError='boom'
        rootId='gone'
        onRootChange={noop}
      />
    </I18nContext.Provider>
  )
  const alert = html.match(/<div[^>]*role="alert"[^>]*>/)?.[0] ?? ''
  expect(alert).toContain('tabindex="-1"')
  expect(html).toContain('boom')
})
