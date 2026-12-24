// connectors/local — the data source of the desktop and mobile app: a SQLite file on the device.
export type { SqlDriver, SqlStatement, SqlValue } from './driver'
export { createLocalGateway } from './gateway'
export { migrate } from './migrate'
