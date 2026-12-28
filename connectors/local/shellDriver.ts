import { BatchChangesError, type SqlDriver, type SqlValue } from './driver'
import type { FileDriver } from './files'

/**
 * Calls a command of the desktop shell (`src-tauri/src`): Tauri's `invoke`, passed in so
 * this file needs no shell to be tested.
 */
export type Invoke = <T>(
  command: string,
  args?: Record<string, unknown> | Uint8Array,
  options?: { headers: Record<string, string> }
) => Promise<T>

/** How a command fails: `Failure` in `src-tauri/src/failure.rs`. */
type Failure =
  | { kind: 'sql' | 'io'; message: string }
  | { kind: 'changes'; index: number; expected: number; actual: number }
  | { kind: 'not_found' }

const isFailure = (value: unknown): value is Failure =>
  typeof value === 'object' && value !== null && 'kind' in value

/** The command's failure as the error the local gateway knows how to read. */
function toError(failure: unknown): Error {
  if (failure instanceof Error) return failure
  if (!isFailure(failure)) return new Error(String(failure))
  if (failure.kind === 'changes') {
    return new BatchChangesError(
      failure.index,
      failure.expected,
      failure.actual
    )
  }
  return new Error(
    failure.kind === 'not_found' ? 'no such file' : failure.message
  )
}

/**
 * The driver on the database file of one family tree of the device (`tree`: its id),
 * through the shell's two SQL commands.
 */
export function shellSqlDriver(invoke: Invoke, tree: string): SqlDriver {
  return {
    query: (sql, params) =>
      invoke<Record<string, SqlValue>[]>('sql_query', {
        tree,
        sql,
        params
      }).catch((failure) => {
        throw toError(failure)
      }),
    async batch(statements) {
      await invoke('sql_batch', { tree, statements }).catch((failure) => {
        throw toError(failure)
      })
    }
  }
}

/**
 * Files in the photo folder of the family tree `tree`. `address` turns `bucket/path` into what an `<img>` of
 * the app can load.
 */
export function shellFileDriver(
  invoke: Invoke,
  tree: string,
  address: (path: string) => string
): FileDriver {
  return {
    async write(path, data) {
      await invoke('file_write', new Uint8Array(await data.arrayBuffer()), {
        // Headers carry ASCII only.
        headers: { 'x-tree': tree, 'x-path': encodeURIComponent(path) }
      }).catch((failure) => {
        throw toError(failure)
      })
    },
    async read(path) {
      try {
        return new Blob([
          await invoke<ArrayBuffer>('file_read', { tree, path })
        ])
      } catch (failure) {
        if (isFailure(failure) && failure.kind === 'not_found') return null
        throw toError(failure)
      }
    },
    async remove(path) {
      await invoke('file_remove', { tree, path }).catch((failure) => {
        throw toError(failure)
      })
    },
    url: address
  }
}
