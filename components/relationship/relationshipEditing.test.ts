import { describe, expect, test } from 'bun:test'

import { relationshipControls } from './relationshipEditing'

describe('relationshipControls', () => {
  test('viewer never sees toggle or controls', () => {
    expect(relationshipControls(false, false, 0)).toEqual({
      toggle: false,
      controls: false
    })
    expect(relationshipControls(false, true, 0)).toEqual({
      toggle: false,
      controls: false
    })
    expect(relationshipControls(false, false, 3)).toEqual({
      toggle: false,
      controls: false
    })
    expect(relationshipControls(false, true, 3)).toEqual({
      toggle: false,
      controls: false
    })
  })

  test('editor with relatives sees toggle, and controls only while editing', () => {
    expect(relationshipControls(true, false, 3)).toEqual({
      toggle: true,
      controls: false
    })
    expect(relationshipControls(true, true, 3)).toEqual({
      toggle: true,
      controls: true
    })
  })

  test('editor with no relatives sees controls immediately without toggle', () => {
    expect(relationshipControls(true, false, 0)).toEqual({
      toggle: false,
      controls: true
    })
  })
})
