'use client'

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode
} from 'react'

import type { Connector } from '@/connectors'

import {
  createDataCache,
  type DataCache,
  type DataState,
  type Resource
} from './cache'

const DataContext = createContext<DataCache | null>(null)

/**
 * Gives the screens below their data source, chosen by whoever mounts it: Supabase on the
 * web, the database on the device in the app. What they load is cached here, so it ends
 * with the session. `onWrite` (keep it the same function between renders) is called after
 * each write made through `useConnector()`.
 */
export function ConnectorProvider({
  connector,
  onWrite,
  children
}: {
  connector: Connector
  onWrite?: () => void
  children: ReactNode
}) {
  const cache = useMemo(
    () => createDataCache(connector, onWrite),
    [connector, onWrite]
  )
  return <DataContext.Provider value={cache}>{children}</DataContext.Provider>
}

function useCache(): DataCache {
  const cache = useContext(DataContext)
  if (!cache) throw new Error('No ConnectorProvider above this component')
  return cache
}

/**
 * The data source of the screen. Write through it (pass it, or its `gateway`, to a service)
 * and every list that reads the changed table loads again by itself.
 */
export function useConnector(): Connector {
  return useCache().connector
}

const NOT_LOADED: DataState<never> = {
  data: undefined,
  error: undefined,
  loading: true
}

/**
 * Loads a resource in the browser and keeps it current. No `data` yet: show the loading
 * state; `error` without `data`: throw it, the route's error screen offers to try again.
 */
export function useData<T>(resource: Resource<T>): DataState<T> {
  const cache = useCache()
  const subscribe = useCallback(
    (listener: () => void) => cache.watch(resource, listener),
    [cache, resource]
  )
  return useSyncExternalStore(
    subscribe,
    () => cache.read(resource),
    () => NOT_LOADED
  )
}

/**
 * For a write the connector cannot see (a server action): name the tables it changed, or
 * none for all of them.
 */
export function useInvalidate() {
  const cache = useCache()
  return useCallback(
    (...tables: Parameters<DataCache['invalidate']>) =>
      tables.length > 0 ? cache.invalidate(...tables) : cache.invalidateAll(),
    [cache]
  )
}
