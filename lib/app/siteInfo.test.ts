import { describe, expect, test } from 'bun:test'

import {
  dataHost,
  fetchSiteInfo,
  parseSiteAddress,
  parseSiteInfo
} from './siteInfo'

const answer = {
  name: 'Họ Vạn',
  supabaseUrl: 'https://abc.supabase.co',
  publishableKey: 'pk',
  schemaVersion: '2026_x'
}

describe('parseSiteAddress', () => {
  test('the origin of what was typed, pasted or scanned', () => {
    expect(parseSiteAddress(' giapha.example.com ')).toBe(
      'https://giapha.example.com'
    )
    expect(parseSiteAddress('https://giapha.example.com/dashboard?x=1')).toBe(
      'https://giapha.example.com'
    )
    expect(parseSiteAddress('http://localhost:3000/')).toBe(
      'http://localhost:3000'
    )
    expect(parseSiteAddress('http://127.0.0.1:3000')).toBe(
      'http://127.0.0.1:3000'
    )
  })

  test('refuses plain http away from this device, and what is no address', () => {
    for (const input of [
      'http://giapha.example.com',
      'http://192.168.1.5:3000',
      'javascript:alert(1)',
      'ftp://example.com',
      '',
      '   '
    ]) {
      expect(parseSiteAddress(input)).toBeNull()
    }
  })
})

describe('parseSiteInfo', () => {
  const site = 'https://giapha.example.com'

  test('a full answer', () => {
    expect(parseSiteInfo(site, answer)).toEqual({ site, ...answer })
    expect(dataHost(answer)).toBe('abc.supabase.co')
  })

  test('a site that cannot say its version, or has no name', () => {
    const info = parseSiteInfo(site, {
      ...answer,
      name: ' ',
      schemaVersion: null
    })
    expect(info?.schemaVersion).toBeNull()
    expect(info?.name).toBe(site)
  })

  test('not a family tree: missing parts, or data over plain http', () => {
    for (const body of [
      null,
      'text',
      {},
      { ...answer, supabaseUrl: undefined },
      { ...answer, publishableKey: '' },
      { ...answer, supabaseUrl: 'http://evil.example' },
      { ...answer, supabaseUrl: 'javascript:alert(1)' }
    ]) {
      expect(parseSiteInfo(site, body)).toBeNull()
    }
  })
})

describe('fetchSiteInfo', () => {
  const site = 'https://giapha.example.com'
  const fetching = (respond: () => Response | Promise<Response>) => {
    const seen: { url?: string; init?: RequestInit } = {}
    const fetcher = (async (url: string, init?: RequestInit) => {
      seen.url = url
      seen.init = init
      return respond()
    }) as unknown as typeof fetch
    return { seen, fetcher }
  }

  test('asks the site its public route, without cookies', async () => {
    const { seen, fetcher } = fetching(() => Response.json(answer))
    expect(await fetchSiteInfo(site, fetcher)).toEqual({
      info: { site, ...answer }
    })
    expect(seen.url).toBe(`${site}/api/app/connect`)
    expect(seen.init?.credentials).toBe('omit')
  })

  test('tells an unreachable address from a site that is no family tree', async () => {
    const down = fetching(() => {
      throw new TypeError('Failed to fetch')
    })
    expect(await fetchSiteInfo(site, down.fetcher)).toEqual({
      failure: 'unreachable'
    })
    for (const response of [
      new Response('Not found', { status: 404 }),
      new Response('<html></html>'),
      Response.json({ hello: 'world' })
    ]) {
      const other = fetching(() => response)
      expect(await fetchSiteInfo(site, other.fetcher)).toEqual({
        failure: 'not_a_site'
      })
    }
  })
})
