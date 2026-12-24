import type { Connector, Gateway } from '@/connectors'
import type { TableName } from '@/core'

/**
 * Something a screen shows, loaded in the browser: where it comes from and which tables it
 * reads. Declare each one once, as a constant (`lib/data/resources.ts`).
 */
export interface Resource<T> {
  /** Unique among resources. */
  key: string
  /** The tables it reads: a write to one of them makes it load again. */
  tables: readonly TableName[]
  load(connector: Connector): Promise<T>
}

export interface DataState<T> {
  /** The last loaded value; kept while a newer one loads or after a reload failed. */
  data: T | undefined
  /** Why the last load failed. */
  error: unknown
  loading: boolean
}

interface Entry {
  resource: Resource<unknown>
  state: DataState<unknown>
  listeners: Set<() => void>
  /** Counts the loads, so the answer of an overtaken one is dropped. */
  run: number
}

const NOTHING: DataState<never> = {
  data: undefined,
  error: undefined,
  loading: true
}

const WRITES = new Set<PropertyKey>(['insert', 'update', 'remove', 'upsert'])

/** The connector that reports each write: the table it changed, or nothing for "any table". */
function reporting(
  source: Connector,
  changed: (table?: TableName) => void
): Connector {
  const gateway = new Proxy(source.gateway, {
    get(target, operation: keyof Gateway) {
      const run = target[operation] as (...args: unknown[]) => Promise<unknown>
      if (!WRITES.has(operation)) return run
      return async (table: TableName, ...rest: unknown[]) => {
        const result = await run(table, ...rest)
        changed(table)
        return result
      }
    }
  })
  const procedures = new Proxy(source.procedures, {
    get(target, name: keyof Connector['procedures']) {
      const run = target[name] as (...args: unknown[]) => Promise<unknown>
      return async (...args: unknown[]) => {
        try {
          return await run(...args)
        } finally {
          // A procedure changes several tables, and may have changed some before failing.
          changed()
        }
      }
    }
  })
  return { ...source, gateway, procedures }
}

/**
 * What the screens of one data source have loaded, and the rule that keeps it true: a write
 * through `connector` makes every resource reading that table load again when a screen is
 * showing it, and forgets it otherwise. No screen names what to refresh.
 *
 * `onWrite` is told of each such write too: whoever mounts the cache keeps there what it
 * holds outside of it (the web's server-rendered pages).
 */
export function createDataCache(source: Connector, onWrite?: () => void) {
  const entries = new Map<string, Entry>()

  const set = (entry: Entry, state: DataState<unknown>) => {
    entry.state = state
    for (const listener of entry.listeners) listener()
  }

  function load(entry: Entry) {
    const run = ++entry.run
    const current = () =>
      entries.get(entry.resource.key) === entry && entry.run === run
    const { data, error, loading } = entry.state
    if (!loading || error !== undefined)
      set(entry, { data, error: undefined, loading: true })
    entry.resource.load(connector).then(
      (data) => {
        if (current()) set(entry, { data, error: undefined, loading: false })
      },
      (error: unknown) => {
        if (!current()) return
        const { data } = entry.state
        // The screen keeps showing what it had.
        if (data !== undefined)
          console.error(`Cannot reload ${entry.resource.key}:`, error)
        set(entry, { data, error, loading: false })
        forgetIfFailed(entry)
      }
    )
  }

  // A failure nobody is looking at must not be the first thing the next screen reads.
  function forgetIfFailed(entry: Entry) {
    const { data, error } = entry.state
    if (entry.listeners.size === 0 && error !== undefined && data === undefined)
      entries.delete(entry.resource.key)
  }

  function refresh(entry: Entry) {
    if (entry.listeners.size > 0) load(entry)
    else entries.delete(entry.resource.key)
  }

  /** Makes the resources reading one of `tables` load again. */
  function invalidate(...tables: TableName[]) {
    for (const entry of [...entries.values()])
      if (entry.resource.tables.some((table) => tables.includes(table)))
        refresh(entry)
  }

  function invalidateAll() {
    for (const entry of [...entries.values()]) refresh(entry)
  }

  const connector = reporting(source, (table) => {
    if (table) invalidate(table)
    else invalidateAll()
    onWrite?.()
  })

  return {
    /** The data source; its writes refresh what the screens show. */
    connector,
    invalidate,
    invalidateAll,

    /** What is known of a resource now. The same object until something changes. */
    read<T>(resource: Resource<T>): DataState<T> {
      return (entries.get(resource.key)?.state ?? NOTHING) as DataState<T>
    },

    /**
     * Calls `listener` at each change of the resource, until the returned function is
     * called. The first watcher starts a load, also when a value is already there: it is
     * shown meanwhile, and a write made behind the cache's back is picked up.
     */
    watch<T>(resource: Resource<T>, listener: () => void): () => void {
      let entry = entries.get(resource.key)
      if (!entry) {
        entry = { resource, state: NOTHING, listeners: new Set(), run: 0 }
        entries.set(resource.key, entry)
      }
      const watched = entry
      watched.listeners.add(listener)
      const idle = watched.run === 0 || !watched.state.loading
      if (watched.listeners.size === 1 && idle) load(watched)
      return () => {
        watched.listeners.delete(listener)
        forgetIfFailed(watched)
      }
    }
  }
}

export type DataCache = ReturnType<typeof createDataCache>
