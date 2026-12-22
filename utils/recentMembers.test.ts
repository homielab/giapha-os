import { describe, expect, test } from 'bun:test'

import {
  parseRecentMembers,
  RECENT_MEMBERS_LIMIT,
  withRecentMember
} from './recentMembers'

describe('recent members', () => {
  test('malformed storage gives an empty list', () => {
    for (const raw of [null, '', '{', '{"a":1}', 'null']) {
      expect(parseRecentMembers(raw)).toEqual([])
    }
    expect(parseRecentMembers('["a",1,"b"]')).toEqual(['a', 'b'])
  })
  test('newest first, no duplicates, capped', () => {
    expect(withRecentMember(['a', 'b'], 'b')).toEqual(['b', 'a'])
    const full = Array.from({ length: RECENT_MEMBERS_LIMIT }, (_, i) => `${i}`)
    const next = withRecentMember(full, 'new')
    expect(next).toHaveLength(RECENT_MEMBERS_LIMIT)
    expect(next[0]).toBe('new')
  })
})
