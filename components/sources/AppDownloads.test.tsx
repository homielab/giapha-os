import { describe, expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'

import AppDownloads from '@/components/sources/AppDownloads'
import { appDownloads } from '@/lib/appLinks'
import { interpolate } from '@/lib/i18n/interpolate'
import { messages } from '@/lib/i18n/messages'
import { I18nContext } from '@/lib/i18n/useI18n'

const noop = () => {}

function render(locale: 'vi' | 'en') {
  const dict = messages[locale]
  return renderToStaticMarkup(
    <I18nContext.Provider
      value={{
        locale,
        messages: dict,
        setLocale: noop,
        t: (key, values) => interpolate(dict[key], values)
      }}>
      <AppDownloads />
    </I18nContext.Provider>
  )
}

describe('AppDownloads', () => {
  test('links only to the configured addresses, and marks the rest as coming soon', () => {
    const downloads = appDownloads()
    const hrefs = downloads.flatMap((d) => d.links.map((link) => link.href))
    const unreleased = downloads.filter((d) => d.links.length === 0).length
    for (const locale of ['vi', 'en'] as const) {
      const html = render(locale)
      expect(html.match(/<a /g)?.length ?? 0).toBe(hrefs.length)
      for (const href of hrefs) expect(html).toContain(`href="${href}"`)
      expect(html.split(messages[locale].comingSoon).length - 1).toBe(
        unreleased
      )
    }
  })
})
