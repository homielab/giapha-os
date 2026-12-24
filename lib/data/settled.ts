interface Timers {
  set: (run: () => void, ms: number) => unknown
  clear: (timer: never) => void
}

/** How long after the last write the writes count as settled. */
const WAIT_MS = 300

/**
 * Turns a burst of calls into one: `run` is called once, `wait` ms after the last call.
 * A save of several writes, or a list written row by row, reports each write; what
 * follows them (a server refresh) is wanted once. `flush()` runs a pending call at once.
 */
export function onceSettled(
  run: () => void,
  wait = WAIT_MS,
  // Called as plain functions: a browser's `setTimeout` refuses any other `this`.
  timers: Timers = {
    set: (run, ms) => setTimeout(run, ms),
    clear: (timer) => clearTimeout(timer)
  }
) {
  let timer: unknown
  let pending = false
  const fire = () => {
    pending = false
    run()
  }
  const call = () => {
    if (pending) timers.clear(timer as never)
    pending = true
    timer = timers.set(fire, wait)
  }
  call.flush = () => {
    if (!pending) return
    timers.clear(timer as never)
    fire()
  }
  return call
}
