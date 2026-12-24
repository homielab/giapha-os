import type { Connector, Procedures } from '..'
import { ConnectorError } from '../errors'
import { createLocalConnector } from '../local'
import { bunSqliteDriver } from '../local/bunSqliteDriver'
import { memoryFileDriver } from '../local/memoryFileDriver'
import { migrate } from '../local/migrate'

// The data source of the tests of repositories and services: the local connector on a real
// SQLite database in memory with the app's schema, files kept in memory. A test may
// replace procedures, such as by ones that fail like a database older than the app. Tests only.

export interface TestConnector extends Connector {
  /** Stored files, as `bucket/path` → content. */
  stored: Map<string, Blob>
  close(): void
}

export async function openSqlite(
  procedures: Partial<Procedures> = {}
): Promise<TestConnector> {
  const driver = bunSqliteDriver()
  await migrate(driver)
  const fileDriver = memoryFileDriver()
  const connector = createLocalConnector(driver, fileDriver)
  return {
    ...connector,
    procedures: { ...connector.procedures, ...procedures },
    stored: fileDriver.files,
    close: () => driver.close()
  }
}

type Operation = keyof Connector['gateway']

/**
 * The gateway with some calls replaced, to test what a caller does when the data source
 * fails or refuses: `decide` gets each call and answers `'fail'` (the call rejects with a
 * `ConnectorError` whose message is `boom`), `'refuse'` (it changes nothing and resolves to
 * no rows, like a write the user may not do) or nothing (the call goes through).
 */
export function intercept(
  gateway: Connector['gateway'],
  decide: (operation: Operation, table: string) => 'fail' | 'refuse' | void
): Connector['gateway'] {
  return new Proxy(gateway, {
    get(target, operation: Operation) {
      return async (table: string, ...rest: unknown[]) => {
        const verdict = decide(operation, table)
        if (verdict === 'fail') throw new ConnectorError('unknown', 'boom')
        if (verdict === 'refuse') return operation === 'count' ? 0 : []
        return (target[operation] as (...args: unknown[]) => unknown)(
          table,
          ...rest
        )
      }
    }
  })
}
