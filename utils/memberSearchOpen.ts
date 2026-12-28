import { useSyncExternalStore } from 'react'

let open = false
const listeners = new Set<() => void>()

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** Open, close or toggle the global member search dialog from any trigger. */
export function setMemberSearchOpen(
  value: boolean | ((v: boolean) => boolean)
) {
  const next = typeof value === 'function' ? value(open) : value
  if (next === open) return
  open = next
  listeners.forEach((listener) => listener())
}

/** Whether the global member search dialog is open. */
export function useMemberSearchOpen(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => open,
    () => false
  )
}
