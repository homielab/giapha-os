// connectors/local — the data source of the desktop and mobile app: a SQLite file on the device.
import { LOCAL_USER_ID } from '@/core'

import { withSamplePhotos } from '../sampleFiles'
import type { Connector, CurrentSession } from '../types'
import type { SqlDriver } from './driver'
import { createLocalFiles, type FileDriver } from './files'
import { createLocalGateway } from './gateway'
import { createLocalProcedures } from './procedures'
import { createLocalQueries } from './queries'

export {
  BatchChangesError,
  type SqlDriver,
  type SqlStatement,
  type SqlValue
} from './driver'
export { createLocalFiles, type FileDriver } from './files'
export { createLocalGateway } from './gateway'
export { memoryFileDriver } from './memoryFileDriver'
export { migrate } from './migrate'
export { createLocalProcedures } from './procedures'
export { createLocalQueries } from './queries'

// The device has one user, who may do everything; rows they add carry this id.
const LOCAL_SESSION: CurrentSession = {
  user: { id: LOCAL_USER_ID, email: null },
  profile: {
    id: LOCAL_USER_ID,
    role: 'admin',
    is_active: true,
    created_at: '1970-01-01T00:00:00.000Z',
    updated_at: '1970-01-01T00:00:00.000Z'
  }
}

/**
 * Data on one SQLite database (already migrated) and files in one folder. One user, so no
 * accounts.
 */
export function createLocalConnector(
  sql: SqlDriver,
  files: FileDriver
): Connector {
  return {
    gateway: createLocalGateway(sql),
    queries: createLocalQueries(sql),
    files: withSamplePhotos(createLocalFiles(files)),
    procedures: createLocalProcedures(sql),
    session: { current: async () => LOCAL_SESSION },
    accounts: null,
    capabilities: { accounts: false }
  }
}
