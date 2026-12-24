import { useCallback, useSyncExternalStore } from 'react'

import { burnProgress } from '@/utils/hall/incense'

/** The sticks get shorter in steps too small to see. */
const STEPS = 360
const TICK_MS = 10_000

const subscribe = (onChange: () => void) => {
  const timer = setInterval(onChange, TICK_MS)
  return () => clearInterval(timer)
}

/**
 * How far the incense lit at `litAt` has burnt, from 0 to 1, kept up to date
 * while the page is open. `serverNow` is the time the page was rendered, so
 * the server and the first client render agree.
 */
export function useBurnProgress(
  litAt: string | null,
  serverNow: number
): number {
  const at = useCallback(
    (now: number) => Math.round(burnProgress(litAt, now) * STEPS) / STEPS,
    [litAt]
  )
  return useSyncExternalStore(
    subscribe,
    () => at(Date.now()),
    () => at(serverNow)
  )
}
