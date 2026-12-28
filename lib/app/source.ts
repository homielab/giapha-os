import type { Connector, CurrentSession } from '@/connectors'
import { createLocalConnector, migrate } from '@/connectors/local'
import { objectUrlFileDriver } from '@/connectors/local/objectUrlFileDriver'

import { inShell, openShellDrivers } from './shell'

/** The data the app works on, and who is using it. */
export interface Source {
  connector: Connector
  session: CurrentSession
}

const opened = new Map<string, Promise<Source>>()

/**
 * Opens a family tree of this device (`lib/app/trees.ts` lists them), once per run.
 *
 * In the desktop shell that is the tree's database file and photo folder; a new file gets
 * the schema, one written by an older app is brought up to date, one written by a newer
 * app is refused untouched.
 *
 * Outside the desktop shell there is no database file: each tree lives in the browser's
 * memory and is empty again when the page is reloaded. That is the preview used to
 * develop and check the app build in a browser.
 */
export function openSource(tree: string): Promise<Source> {
  let source = opened.get(tree)
  if (!source) {
    source = (inShell() ? openDevice(tree) : openPreview()).catch((error) => {
      // A failed start may be tried again.
      opened.delete(tree)
      throw error
    })
    opened.set(tree, source)
  }
  return source
}

/** The tree was removed: nothing of it stays in this run. */
export function forgetSource(tree: string) {
  opened.delete(tree)
}

async function openDevice(tree: string): Promise<Source> {
  const { sql, files } = await openShellDrivers(tree)
  await migrate(sql)
  return withSession(createLocalConnector(sql, files))
}

async function withSession(connector: Connector): Promise<Source> {
  const session = await connector.session.current()
  if (!session) throw new Error('the local data source has no user')
  return { connector, session }
}

async function openPreview(): Promise<Source> {
  // Loaded on demand: SQLite compiled to WebAssembly is not small.
  const { wasmSqliteDriver } =
    await import('@/connectors/local/wasmSqliteDriver')
  const sql = await wasmSqliteDriver()
  await migrate(sql)
  return withSession(createLocalConnector(sql, objectUrlFileDriver()))
}
