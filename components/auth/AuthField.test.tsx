import { describe, expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'

import { AuthField } from '@/components/auth/AuthFormParts'
import { messages } from '@/lib/i18n/messages'
import { I18nContext } from '@/lib/i18n/useI18n'

const render = (type: string, autoComplete = 'current-password') =>
  renderToStaticMarkup(
    <I18nContext.Provider
      value={{
        locale: 'vi',
        messages: messages.vi,
        setLocale: () => {},
        t: (key) => messages.vi[key]
      }}>
      <AuthField
        id='field'
        label='Field'
        type={type}
        autoComplete={autoComplete}
        value='typed'
        onChange={() => {}}
      />
    </I18nContext.Provider>
  )

describe('AuthField', () => {
  test('a password is hidden at first, with a button that does not submit', () => {
    const html = render('password')
    expect(html).toContain('type="password"')
    expect(html).toContain('autoComplete="current-password"')
    expect(html).toMatch(/<button type="button"[^>]*aria-controls="field"/)
  })

  test('other fields have no such button', () => {
    expect(render('email')).not.toContain('<button')
  })

  test('a username field is plain text that is not capitalised or corrected', () => {
    const html = render('text', 'username')
    expect(html).toContain('type="text"')
    expect(html).toContain('autoComplete="username"')
    expect(html).toContain('autoCapitalize="none"')
    expect(html).toContain('spellCheck="false"')
  })
})
