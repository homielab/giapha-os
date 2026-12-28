/** The part of `document` the watch needs; a plain EventTarget in tests. */
export interface TypingSource extends EventTarget {
  activeElement: unknown
}

/**
 * Tells `onChange` whether a text field has the focus, i.e. whether the
 * on-screen keyboard is likely open. A press that takes the focus away is
 * reported only after it has ended: what appears when typing stops (the
 * phone's bottom bar) would otherwise move the page under the finger and the
 * tap would land on something else. Returns the function that stops the watch.
 */
export function watchTyping(
  source: TypingSource,
  isTextField: (element: unknown) => boolean,
  onChange: (typing: boolean) => void
): () => void {
  let pressing = false
  let timer: ReturnType<typeof setTimeout> | undefined

  // During a press the focus is read once the press is over: the pressed
  // button takes the focus too.
  const onFocusIn = (event: Event) => {
    if (!pressing) onChange(isTextField(event.target))
  }
  const onFocusOut = (event: Event) => {
    if (pressing) return
    onChange(isTextField((event as FocusEvent).relatedTarget))
  }
  // `mousedown` comes just before the field loses the focus, with a mouse and
  // after a tap alike; `pointerdown` would also start for a scroll, which has
  // no end to wait for.
  const onPressStart = () => {
    pressing = true
    clearTimeout(timer)
  }
  // After `mouseup` the click is still to come: wait until it has been handled.
  const onPressEnd = () => {
    if (!pressing) return
    clearTimeout(timer)
    timer = setTimeout(() => {
      pressing = false
      onChange(isTextField(source.activeElement))
    }, 0)
  }

  const listeners: [string, (event: Event) => void][] = [
    ['focusin', onFocusIn],
    ['focusout', onFocusOut],
    ['mousedown', onPressStart],
    ['mouseup', onPressEnd],
    ['click', onPressEnd],
    ['dragend', onPressEnd]
  ]
  for (const [type, listener] of listeners)
    source.addEventListener(type, listener, true)
  return () => {
    clearTimeout(timer)
    for (const [type, listener] of listeners)
      source.removeEventListener(type, listener, true)
  }
}
