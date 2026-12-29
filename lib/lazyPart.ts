import { useSyncExternalStore, type ComponentType } from 'react'

/** A component whose code is fetched the first time someone needs it. */
export interface LazyPart<P> {
  /** Fetches the code; after a failure the next call tries again. */
  load: () => Promise<ComponentType<P>>
  /** Starts fetching early (hover, focus); a failure waits for the real use. */
  preload: () => void
  /** The component, or null until its code is here. */
  current: () => ComponentType<P> | null
  subscribe: (listener: () => void) => () => void
}

export function lazyPart<P>(
  fetchPart: () => Promise<{ default: ComponentType<P> }>
): LazyPart<P> {
  let loaded: ComponentType<P> | null = null
  let pending: Promise<ComponentType<P>> | null = null
  const listeners = new Set<() => void>()

  const load = () => {
    if (loaded) return Promise.resolve(loaded)
    pending ??= fetchPart().then(
      (part) => {
        loaded = part.default
        pending = null
        listeners.forEach((listener) => listener())
        return loaded
      },
      (error: unknown) => {
        pending = null
        throw error
      }
    )
    return pending
  }

  return {
    load,
    preload: () => void load().catch(() => {}),
    current: () => loaded,
    subscribe: (listener) => {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    }
  }
}

/** The component of `part` once its code is here, else null. */
export function useLoadedPart<P>(part: LazyPart<P>): ComponentType<P> | null {
  return useSyncExternalStore(part.subscribe, part.current, () => null)
}

/** For the control that opens `part`: fetch when the pointer or the focus reaches it. */
export function preloadProps(part: Pick<LazyPart<never>, 'preload'>) {
  return { onPointerEnter: part.preload, onFocus: part.preload }
}
