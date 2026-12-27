import { describe, expect, test } from 'bun:test'

import nextConfig from '@/next.config'

import { memberEditHref, memberHref, OLD_MEMBER_LINKS } from './memberLinks'

// What Next.js matches a redirect's `source` with; it ships without types.
const { match } = (await import(
  'next/dist/compiled/path-to-regexp' as string
)) as {
  match: (
    source: string
  ) => (path: string) => false | { params: { id: string } }
}

const ID = '0b9d7f0e-3c56-4c1f-9a51-6f2b1c7d8e90'

/** Where the server sends a path: the first rule that matches, as in Next.js. */
function redirected(path: string): string | undefined {
  for (const { source, destination } of OLD_MEMBER_LINKS) {
    const found = match(source)(path)
    if (found) return destination.replace(':id', found.params.id)
  }
  return undefined
}

describe('member links', () => {
  test('links from before the id was a query lead to the same member', () => {
    expect(redirected(`/dashboard/members/${ID}`)).toBe(memberHref(ID))
    expect(redirected(`/dashboard/members/${ID}/edit`)).toBe(memberEditHref(ID))
  })

  test('the pages under /dashboard/members are not redirected', () => {
    for (const page of ['', '/new', '/detail', '/edit', `/${ID}/other`])
      expect(redirected(`/dashboard/members${page}`)).toBeUndefined()
  })

  test('the server is configured with these redirects', async () => {
    expect(await nextConfig.redirects!()).toEqual(
      OLD_MEMBER_LINKS.map((link) => ({ ...link, permanent: false }))
    )
  })
})
