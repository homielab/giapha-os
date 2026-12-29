import { describe, expect, test } from 'bun:test'

import { createBackGesture, type BackWatcher } from './backGesture'

/** A phone: `back()` ends the live watcher like the browser does. */
function phone() {
  let live: BackWatcher | null = null
  let leftPage = 0
  const watchBack = createBackGesture(() => {
    if (live) throw new Error('only one watcher at a time')
    const watcher: BackWatcher = {
      onclose: null,
      destroy: () => {
        live = null
      }
    }
    return (live = watcher)
  })
  return {
    watchBack,
    leftPage: () => leftPage,
    back: () => {
      const watcher = live
      if (!watcher) return void leftPage++
      live = null
      watcher.onclose?.(new Event('close'))
    }
  }
}

describe('back gesture', () => {
  test('reaches the dialog on top, then the one below, then the page', () => {
    const { watchBack, back, leftPage } = phone()
    const calls: string[] = []
    const closeForm = watchBack(() => {
      calls.push('form')
      closeForm()
    })
    const closeQuestion = watchBack(() => {
      calls.push('question')
      closeQuestion()
    })
    back()
    back()
    expect(calls).toEqual(['question', 'form'])
    expect(leftPage()).toBe(0)
    back()
    expect(leftPage()).toBe(1)
  })

  test('a dialog that stays open hears every gesture', () => {
    const { watchBack, back, leftPage } = phone()
    let asked = 0
    watchBack(() => asked++)
    back()
    back()
    back()
    expect(asked).toBe(3)
    expect(leftPage()).toBe(0)
  })

  test('works without the browser feature', () => {
    const stop = createBackGesture(() => null)(() => {})
    expect(stop).not.toThrow()
  })
})
