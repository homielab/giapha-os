import { describe, expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'

import MemberAvatarField from '@/components/member/MemberAvatarField'
import { AppConfigProvider } from '@/lib/data/AppConfigProvider'
import {
  LOCAL_APP_FEATURES,
  WEB_FEATURES,
  type AppFeatures
} from '@/lib/data/appFeatures'
import { interpolate } from '@/lib/i18n/interpolate'
import { messages } from '@/lib/i18n/messages'
import { I18nContext } from '@/lib/i18n/useI18n'

const noop = () => {}

const render = (features: AppFeatures, avatarPreview: string | null) =>
  renderToStaticMarkup(
    <I18nContext.Provider
      value={{
        locale: 'vi',
        messages: messages.vi,
        setLocale: noop,
        t: (key, values) => interpolate(messages.vi[key], values)
      }}>
      <AppConfigProvider
        value={{
          siteName: 'Họ Vạn',
          shortName: 'Vạn',
          locale: 'vi',
          ...features,
          session: { userId: 'u1', isAdmin: true, isEditor: true }
        }}>
        <MemberAvatarField
          avatarPreview={avatarPreview}
          gender='male'
          fullName='An'
          processingAvatar={false}
          onProcessingChange={noop}
          onFileSelected={noop}
          onRemove={noop}
          onError={noop}
        />
      </AppConfigProvider>
    </I18nContext.Provider>
  )

describe('the photo in the member form', () => {
  test('in the app, a photo without an address shows the placeholder', () => {
    expect(render(LOCAL_APP_FEATURES, 'p1_an.jpg')).not.toContain('<img')
  })

  test('on the web it is asked from the server', () => {
    expect(render(WEB_FEATURES, 'p1_an.jpg')).toContain('/api/avatar?path=')
  })

  test('a photo just chosen shows in both', () => {
    for (const features of [LOCAL_APP_FEATURES, WEB_FEATURES])
      expect(render(features, 'blob:x')).toContain('src="blob:x"')
  })
})
