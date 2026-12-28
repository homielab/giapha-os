import { describe, expect, test } from 'bun:test'

import { adminLinks, USERS_HREF } from '@/components/layout/dashboardLinks'

import {
  CLOUD_APP_FEATURES,
  LOCAL_APP_FEATURES,
  WEB_FEATURES
} from './AppConfigProvider'

describe('what the web has and a family tree on the device has not', () => {
  test('accounts: sign-out and the users page', () => {
    expect(WEB_FEATURES.accounts).toBe(true)
    expect(LOCAL_APP_FEATURES.accounts).toBe(false)
    const hrefs = (features: typeof WEB_FEATURES) =>
      adminLinks(features).map((link) => link.href)
    expect(hrefs(WEB_FEATURES)).toContain(USERS_HREF)
    expect(hrefs(LOCAL_APP_FEATURES)).not.toContain(USERS_HREF)
  })

  test('the app connected to a family site: accounts, but no page of the web server', () => {
    expect(CLOUD_APP_FEATURES.accounts).toBe(true)
    expect(adminLinks(CLOUD_APP_FEATURES).map((link) => link.href)).toContain(
      USERS_HREF
    )
    expect(CLOUD_APP_FEATURES.avatarRoute).toBe(false)
    expect(CLOUD_APP_FEATURES.upgradePage).toBe(false)
    expect(CLOUD_APP_FEATURES.useAppPage).toBe(false)
    expect(CLOUD_APP_FEATURES.backupReminder).toBe(false)
    expect(CLOUD_APP_FEATURES.treesPage).toBe(true)
  })

  test('the server route for photos', () => {
    expect(WEB_FEATURES.avatarRoute).toBe(true)
    expect(LOCAL_APP_FEATURES.avatarRoute).toBe(false)
  })
})
