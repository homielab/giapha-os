import type { Connector, FileStore, Procedures } from '..'
import { ConnectorError } from '../errors'
import { bunSqliteDriver } from '../local/bunSqliteDriver'
import { createLocalGateway } from '../local/gateway'
import { migrate } from '../local/migrate'

// The data source of the tests of repositories and services: a real SQLite database in
// memory with the app's schema, files kept in a map, and no procedures (as on a database
// older than the app) unless the test gives some. Tests only.

export interface TestConnector extends Connector {
  /** Stored files, as `bucket/path` → content type. */
  stored: Map<string, string>
  close(): void
}

export async function openSqlite(
  procedures: Partial<Procedures> = {}
): Promise<TestConnector> {
  const driver = bunSqliteDriver()
  await migrate(driver)
  const stored = new Map<string, string>()
  const files: FileStore = {
    async upload(bucket, path, _file, { contentType }) {
      stored.set(`${bucket}/${path}`, contentType)
    },
    async remove(bucket, paths) {
      for (const path of paths) stored.delete(`${bucket}/${path}`)
    }
  }
  return {
    gateway: createLocalGateway(driver),
    files,
    procedures: {
      updateGenerations: async () => {
        throw new ConnectorError('missing_procedure', 'update_generations')
      },
      ...procedures
    },
    // The app on a device: one user, no accounts.
    capabilities: { accounts: false },
    stored,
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
