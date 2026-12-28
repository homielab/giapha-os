// The addresses of photos kept on a family's server are signed and stop working after a
// day (`AVATAR_SIGNED_URL_TTL_SECONDS`). The web falls back to its own `/api/avatar`; the
// app has no server, so it asks for new addresses while the old ones still work.

/** Ask again this long after the last time; the data source reuses an address for 12 h. */
export const RESIGN_AFTER_MS = 6 * 60 * 60 * 1000
const CHECK_EVERY_MS = 5 * 60 * 1000

/**
 * Calls `onDue` each time `RESIGN_AFTER_MS` has passed. A timer alone would be late after
 * the device slept, so the time is also checked when the window is shown again. Returns
 * the function that stops it.
 */
export function watchResign(
  onDue: () => void,
  now: () => number = Date.now
): () => void {
  let last = now()
  const check = () => {
    if (now() - last < RESIGN_AFTER_MS) return
    last = now()
    onDue()
  }
  const timer = setInterval(check, CHECK_EVERY_MS)
  const shown = () => {
    if (document.visibilityState === 'visible') check()
  }
  document.addEventListener('visibilitychange', shown)
  window.addEventListener('focus', check)
  return () => {
    clearInterval(timer)
    document.removeEventListener('visibilitychange', shown)
    window.removeEventListener('focus', check)
  }
}
