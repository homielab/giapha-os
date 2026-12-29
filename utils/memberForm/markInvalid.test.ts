import { describe, expect, test } from 'bun:test'

import { markInvalid } from './markInvalid'

const control = (attrs: Record<string, string> = {}) => {
  const map = new Map(Object.entries(attrs))
  return {
    map,
    getAttribute: (name: string) => map.get(name) ?? null,
    setAttribute: (name: string, value: string) => void map.set(name, value),
    removeAttribute: (name: string) => void map.delete(name)
  }
}

describe('markInvalid', () => {
  test('marks the control, ties it to the message and undoes both', () => {
    const field = control()
    const undo = markInvalid(field, 'message')
    expect(field.map.get('aria-invalid')).toBe('true')
    expect(field.map.get('aria-describedby')).toBe('message')
    undo()
    expect(field.map.has('aria-invalid')).toBe(false)
    expect(field.map.has('aria-describedby')).toBe(false)
  })

  test('keeps the descriptions the control has, also one set meanwhile', () => {
    const field = control({ 'aria-describedby': 'hint' })
    const undo = markInvalid(field, 'message')
    expect(field.map.get('aria-describedby')).toBe('hint message')
    field.map.set('aria-describedby', 'other')
    undo()
    expect(field.map.get('aria-describedby')).toBe('other')
  })

  test('marking twice names the message once', () => {
    const field = control()
    markInvalid(field, 'message')
    markInvalid(field, 'message')
    expect(field.map.get('aria-describedby')).toBe('message')
  })
})
