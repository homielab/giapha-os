import { expect, test } from 'bun:test'

import { onceSettled } from './settled'

/** Timers the test fires itself. */
function clock() {
  const waiting = new Map<number, () => void>()
  let next = 0
  return {
    waiting,
    timers: {
      set: (run: () => void) => {
        waiting.set(++next, run)
        return next
      },
      clear: (timer: never) => void waiting.delete(timer)
    },
    elapse: () => {
      const due = [...waiting.values()]
      waiting.clear()
      due.forEach((run) => run())
    }
  }
}

test('many calls in a row run once, after the last one', () => {
  const { timers, waiting, elapse } = clock()
  let runs = 0
  const settled = onceSettled(() => runs++, 300, timers)
  settled()
  settled()
  settled()
  expect(runs).toBe(0)
  expect(waiting.size).toBe(1)
  elapse()
  expect(runs).toBe(1)
})

test('a call after the run starts a new wait', () => {
  const { timers, elapse } = clock()
  let runs = 0
  const settled = onceSettled(() => runs++, 300, timers)
  settled()
  elapse()
  settled()
  elapse()
  expect(runs).toBe(2)
})

test('flush runs what is pending at once, and nothing when nothing is', () => {
  const { timers, waiting, elapse } = clock()
  let runs = 0
  const settled = onceSettled(() => runs++, 300, timers)
  settled.flush()
  expect(runs).toBe(0)
  settled()
  settled.flush()
  expect(runs).toBe(1)
  expect(waiting.size).toBe(0)
  elapse()
  expect(runs).toBe(1)
})

test('the default timers are called the way a browser accepts', () => {
  const real = { set: globalThis.setTimeout, clear: globalThis.clearTimeout }
  const owners: unknown[] = []
  let fire = () => {}
  globalThis.setTimeout = function (this: unknown, run: () => void) {
    owners.push(this)
    fire = run
    return 1
  } as unknown as typeof setTimeout
  globalThis.clearTimeout = function (this: unknown) {
    owners.push(this)
  } as typeof clearTimeout
  try {
    let runs = 0
    const settled = onceSettled(() => runs++)
    settled()
    settled()
    fire()
    expect(runs).toBe(1)
    // A browser throws "Illegal invocation" when `this` is another object.
    expect(owners).toHaveLength(3)
    expect(owners.every((owner) => owner === undefined)).toBe(true)
  } finally {
    globalThis.setTimeout = real.set
    globalThis.clearTimeout = real.clear
  }
})
