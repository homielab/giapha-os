// connectors/local — the data source of the desktop and mobile app: a SQLite file on the device.
export { createTableSql } from './ddl'
export type { SqlDriver, SqlValue } from './driver'
export { createLocalGateway } from './gateway'
