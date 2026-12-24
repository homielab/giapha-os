import { describe, expect, test } from 'bun:test'

import { canEditCustomEvent } from './customEventMutations'

describe('canEditCustomEvent', () => {
  test('creator and admin can edit, others cannot', () => {
    expect(canEditCustomEvent({ created_by: 'u1' }, 'u1', false)).toBe(true)
    expect(canEditCustomEvent({ created_by: 'u1' }, 'u2', true)).toBe(true)
    expect(canEditCustomEvent({ created_by: 'u1' }, 'u2', false)).toBe(false)
    expect(canEditCustomEvent({ created_by: null }, null, false)).toBe(false)
  })
})
