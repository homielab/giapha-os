import { describe, expect, test } from 'bun:test'

import { APP_LINKS, appDownloads, hasAppLinks, siteAddress } from './appLinks'

describe('appDownloads', () => {
  test('offers no link while no address is configured', () => {
    const none = { ...APP_LINKS, microsoftStore: '', githubRelease: '  ' }
    const downloads = appDownloads(none)
    expect(downloads.length).toBeGreaterThan(0)
    expect(downloads.flatMap((download) => download.links)).toEqual([])
  })

  test('puts the Microsoft Store before the GitHub release on Windows', () => {
    const downloads = appDownloads({
      microsoftStore: 'https://store.example/app',
      githubRelease: 'https://github.example/release'
    })
    const of = (platform: string) =>
      downloads.find((download) => download.platform === platform)?.links
    expect(of('windows')).toEqual([
      { store: 'microsoftStore', href: 'https://store.example/app' },
      { store: 'githubRelease', href: 'https://github.example/release' }
    ])
    expect(of('mac')).toEqual([
      { store: 'githubRelease', href: 'https://github.example/release' }
    ])
  })

  test('has no link for the phones, which are not released', () => {
    const downloads = appDownloads({
      microsoftStore: 'https://store.example/app',
      githubRelease: 'https://github.example/release'
    })
    for (const platform of ['ios', 'android'])
      expect(
        downloads.find((download) => download.platform === platform)?.links
      ).toEqual([])
  })

  test('every configured address is a web link', () => {
    for (const href of Object.values(APP_LINKS))
      if (href) expect(href).toStartWith('https://')
  })
})

describe('siteAddress', () => {
  test('keeps the site and nothing else', () => {
    expect(
      siteAddress(
        'https://admin:secret@ho-nguyen.example/dashboard/app?token=abc#top'
      )
    ).toBe('https://ho-nguyen.example')
    expect(siteAddress('http://localhost:3000/dashboard')).toBe(
      'http://localhost:3000'
    )
  })
})

describe('hasAppLinks', () => {
  test('is false until an address is filled in', () => {
    expect(hasAppLinks({ microsoftStore: '', githubRelease: ' ' })).toBe(false)
    expect(
      hasAppLinks({ microsoftStore: '', githubRelease: 'https://example.com' })
    ).toBe(true)
  })
})
