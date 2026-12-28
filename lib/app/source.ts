import type { Connector, CurrentSession } from '@/connectors'
import { createLocalConnector, migrate } from '@/connectors/local'
import { objectUrlFileDriver } from '@/connectors/local/objectUrlFileDriver'

import { inShell, openShellDrivers } from './shell'

/** The data the app works on, and who is using it. */
export interface Source {
  connector: Connector
  session: CurrentSession
}

let opened: Promise<Source> | undefined

/**
 * Opens the app's data source, once per run.
 *
 * In the desktop shell that is the database file and the photo folder of this device; a new
 * file gets the schema, one written by an older app is brought up to date, one written by
 * a newer app is refused untouched.
 *
 * Outside the desktop shell there is no database file: the family tree lives in the
 * browser's memory and is gone when the page is reloaded. That is the preview used to
 * develop and check the app build in a browser.
 */
export function openSource(): Promise<Source> {
  opened ??= (inShell() ? openDevice() : openPreview()).catch((error) => {
    // A failed start may be tried again.
    opened = undefined
    throw error
  })
  return opened
}

async function openDevice(): Promise<Source> {
  const { sql, files } = await openShellDrivers()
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
