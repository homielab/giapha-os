import { afterEach, beforeEach, describe, expect, test } from 'bun:test'

import { RESIGN_AFTER_MS, watchResign } from './resign'

describe('watchResign', () => {
  const real = {
    document: globalThis.document,
    window: globalThis.window,
    setInterval: globalThis.setInterval,
    clearInterval: globalThis.clearInterval
  }
  let listeners: Record<string, () => void>
  let tick: (() => void) | undefined

  beforeEach(() => {
    listeners = {}
    tick = undefined
    const target = {
      visibilityState: 'visible',
      addEventListener: (name: string, fn: () => void) => {
        listeners[name] = fn
      },
      removeEventListener: (name: string) => {
        delete listeners[name]
      }
    }
    Object.assign(globalThis, {
      document: target,
      window: target,
      setInterval: (fn: () => void) => {
        tick = fn
        return 1
      },
      clearInterval: () => {
        tick = undefined
      }
    })
  })
  afterEach(() => {
    Object.assign(globalThis, real)
  })

  test('is due once the time has passed, also when the timer slept through it', () => {
    let now = 1_000
    let due = 0
    const stop = watchResign(
      () => due++,
      () => now
    )
    tick?.()
    expect(due).toBe(0)
    now += RESIGN_AFTER_MS - 1
    tick?.()
    expect(due).toBe(0)
    // The device slept: no timer ran, the window is shown again long after.
    now += RESIGN_AFTER_MS * 3
    listeners.visibilitychange()
    expect(due).toBe(1)
    listeners.focus()
    tick?.()
    expect(due).toBe(1)
    now += RESIGN_AFTER_MS
    tick?.()
    expect(due).toBe(2)

    stop()
    expect(tick).toBeUndefined()
    expect(Object.keys(listeners)).toEqual([])
  })
})
