import { describe, expect, test } from 'bun:test'

import { isSameOriginRequest } from './sameOrigin'

const request = (headers: Record<string, string>) =>
  new Request('http://tree.example.com/api/x', { method: 'POST', headers })

describe('isSameOriginRequest', () => {
  test("trusts the browser's Sec-Fetch-Site", () => {
    expect(
      isSameOriginRequest(request({ 'sec-fetch-site': 'same-origin' }))
    ).toBe(true)
    for (const site of ['cross-site', 'same-site', 'none']) {
      expect(
        isSameOriginRequest(
          request({
            'sec-fetch-site': site,
            origin: 'http://tree.example.com'
          })
        )
      ).toBe(false)
    }
  })

  test('otherwise compares the Origin host with the host asked', () => {
    expect(
      isSameOriginRequest(request({ origin: 'http://tree.example.com' }))
    ).toBe(true)
    // TLS ended at a proxy: the browser says https, the server sees http.
    expect(
      isSameOriginRequest(request({ origin: 'https://tree.example.com' }))
    ).toBe(true)
    expect(
      isSameOriginRequest(
        request({
          origin: 'https://tree.example.com',
          host: 'tree.example.com'
        })
      )
    ).toBe(true)
    expect(
      isSameOriginRequest(request({ origin: 'https://evil.example' }))
    ).toBe(false)
    expect(
      isSameOriginRequest(
        request({ origin: 'https://tree.example.com.evil.io' })
      )
    ).toBe(false)
    expect(isSameOriginRequest(request({ origin: 'null' }))).toBe(false)
  })

  test('refuses a request that names no origin at all', () => {
    expect(isSameOriginRequest(request({}))).toBe(false)
  })
})
