import { describe, expect, test } from 'bun:test'

import { currentBarHref } from '@/components/layout/bottomBarItems'

describe('currentBarHref', () => {
  test.each([
    ['/dashboard', '/dashboard'],
    ['/dashboard/', '/dashboard'],
    ['/dashboard/members', '/dashboard/members'],
    ['/dashboard/members/abc', '/dashboard/members'],
    ['/dashboard/events', '/dashboard/events'],
    ['/dashboard/stats', null],
    [null, null]
  ] as const)('%s → %s', (pathname, expected) => {
    expect(currentBarHref(pathname)).toBe(expected)
  })
})
