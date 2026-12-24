// connectors/local — the data source of the desktop and mobile app: a SQLite file on the device.
import { ConnectorError } from '../errors'
import type { Connector } from '../types'
import type { SqlDriver } from './driver'
import { createLocalFiles, type FileDriver } from './files'
import { createLocalGateway } from './gateway'
import { createLocalQueries } from './queries'

export type { SqlDriver, SqlStatement, SqlValue } from './driver'
export { createLocalFiles, type FileDriver } from './files'
export { createLocalGateway } from './gateway'
export { memoryFileDriver } from './memoryFileDriver'
export { migrate } from './migrate'
export { createLocalQueries } from './queries'

/**
 * Data on one SQLite database (already migrated) and files in one folder. One user, so no
 * accounts. The procedures are not on SQLite yet: each rejects with `missing_procedure`,
 * which callers already handle as "the database is older than the app".
 */
export function createLocalConnector(
  sql: SqlDriver,
  files: FileDriver
): Connector {
  return {
    gateway: createLocalGateway(sql),
    queries: createLocalQueries(sql),
    files: createLocalFiles(files),
    procedures: {
      updateGenerations: async () => {
        throw new ConnectorError('missing_procedure', 'update_generations')
      }
    },
    capabilities: { accounts: false }
  }
}
