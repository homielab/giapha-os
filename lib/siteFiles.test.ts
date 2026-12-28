import { describe, expect, test } from 'bun:test'

import { robotsTxt, sitemapXml } from './siteFiles'

const site = 'https://family.example'

describe('robots.txt', () => {
  test('keeps search engines out of the dashboard and names the sitemap', () => {
    const lines = robotsTxt(site).split('\n')
    expect(lines).toContain('User-Agent: *')
    expect(lines).toContain('Disallow: /dashboard')
    expect(lines).toContain(`Sitemap: ${site}/sitemap.xml`)
  })
})

describe('sitemap.xml', () => {
  const xml = sitemapXml(site)
  const urls = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => match[1])

  test('lists public pages of this site only, the home page without a slash', () => {
    expect(urls).toContain(site)
    expect(urls.every((url) => url.startsWith(site))).toBe(true)
    expect(urls.some((url) => url.includes('/dashboard'))).toBe(false)
  })

  test('is well-formed for an address with a query', () => {
    expect(sitemapXml('https://a.example/?x=1&y=2')).not.toMatch(/&(?!amp;)/)
    expect(xml.startsWith('<?xml')).toBe(true)
    expect(xml.trimEnd().endsWith('</urlset>')).toBe(true)
  })
})
