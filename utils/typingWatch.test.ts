import { describe, expect, test } from 'bun:test'

import { watchTyping, type TypingSource } from './typingWatch'

const FIELD = 'field'
const BUTTON = 'button'

/** A stand-in for `document`: events carry the names above as their targets. */
function page() {
  const source = new EventTarget() as TypingSource
  source.activeElement = null
  const seen: boolean[] = []
  const stop = watchTyping(
    source,
    (element) => element === FIELD,
    (typing) => seen.push(typing)
  )
  const fire = (type: string, props: Record<string, unknown> = {}) => {
    const event = new Event(type)
    for (const [key, value] of Object.entries(props))
      Object.defineProperty(event, key, { value })
    source.dispatchEvent(event)
  }
  const focus = () => {
    source.activeElement = FIELD
    fire('focusin', { target: FIELD })
  }
  const blurTo = (next: string | null) => {
    source.activeElement = next
    fire('focusout', { target: FIELD, relatedTarget: next })
  }
  /** Timers queued so far have run. */
  const settled = () => new Promise((resolve) => setTimeout(resolve, 0))
  return { source, seen, stop, fire, focus, blurTo, settled }
}

describe('watchTyping', () => {
  test('follows the focus when nothing is pressed', () => {
    const { seen, focus, blurTo } = page()
    focus()
    blurTo(null)
    expect(seen).toEqual([true, false])
  })

  test('a press that takes the focus is reported after its click', async () => {
    const { seen, fire, focus, blurTo, settled } = page()
    focus()
    fire('mousedown')
    blurTo(BUTTON)
    // The pressed button takes the focus.
    fire('focusin', { target: BUTTON })
    fire('mouseup')
    fire('click')
    // The click has been handled with the keyboard state still "typing".
    expect(seen).toEqual([true])
    await settled()
    expect(seen).toEqual([true, false])
  })

  test('a press that moves to another field keeps typing', async () => {
    const { seen, source, fire, focus, settled } = page()
    focus()
    fire('mousedown')
    source.activeElement = FIELD
    fire('focusout', { relatedTarget: FIELD })
    fire('focusin', { target: FIELD })
    fire('mouseup')
    await settled()
    expect(seen.at(-1)).toBe(true)
    expect(seen).not.toContain(false)
  })

  test('stops listening and drops a pending report', async () => {
    const { seen, stop, fire, focus, blurTo, settled } = page()
    focus()
    fire('mousedown')
    blurTo(BUTTON)
    fire('mouseup')
    stop()
    await settled()
    focus()
    expect(seen).toEqual([true])
  })
})
