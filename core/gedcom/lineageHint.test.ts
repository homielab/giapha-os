import { describe, expect, test } from 'bun:test'

import { needsLineageOrder } from './lineageHint'

const marriage = { type: 'marriage' }
const child = { type: 'biological_child' }

describe('needsLineageOrder', () => {
  test('a file without generations needs it', () => {
    expect(
      needsLineageOrder({
        persons: [{ generation: null }, {}],
        relationships: [child]
      })
    ).toBe(true)
  })

  test('marriages with nobody married in need it, even with generations', () => {
    expect(
      needsLineageOrder({
        persons: [
          { generation: 1, is_in_law: false },
          { generation: 1, is_in_law: false }
        ],
        relationships: [marriage]
      })
    ).toBe(true)
  })

  test('a file with generations and in-law marks does not', () => {
    expect(
      needsLineageOrder({
        persons: [{ generation: 1 }, { generation: null, is_in_law: true }],
        relationships: [marriage, child]
      })
    ).toBe(false)
  })

  test('generations without any marriage are enough', () => {
    expect(
      needsLineageOrder({
        persons: [{ generation: 1 }, { generation: 2 }],
        relationships: [child]
      })
    ).toBe(false)
  })

  test('an empty file does not', () => {
    expect(needsLineageOrder({ persons: [], relationships: [] })).toBe(false)
  })
})
