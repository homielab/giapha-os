import { describe, expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'

import AboutPrivacy from '@/components/home/AboutPrivacy'
import { interpolate } from '@/lib/i18n/interpolate'
import { messages } from '@/lib/i18n/messages'
import { I18nContext } from '@/lib/i18n/useI18n'

const noop = () => {}

function render(locale: 'vi' | 'en', inApp: boolean) {
  const dict = messages[locale]
  return renderToStaticMarkup(
    <I18nContext.Provider
      value={{
        locale,
        messages: dict,
        setLocale: noop,
        t: (key, values) => interpolate(dict[key], values)
      }}>
      <AboutPrivacy inApp={inApp} />
    </I18nContext.Provider>
  )
}

describe('AboutPrivacy', () => {
  test('in the app: says the data is on the device and never names Supabase', () => {
    for (const locale of ['vi', 'en'] as const) {
      const html = render(locale, true)
      expect(html).not.toContain('Supabase')
      expect(html).toContain(messages[locale].aboutLocalData)
    }
  })

  test('on the web: the self-hosting text', () => {
    for (const locale of ['vi', 'en'] as const) {
      const html = render(locale, false)
      expect(html).toContain(messages[locale].selfHostedText)
      expect(html).not.toContain(messages[locale].aboutLocalData)
    }
  })
})
