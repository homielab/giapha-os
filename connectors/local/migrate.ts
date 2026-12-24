import { ConnectorError } from '../errors'
import type { SqlDriver } from './driver'
import { MIGRATIONS } from './migrations'

/** The number of the last migration a database ran; 0 for a new file. */
export async function schemaVersion(driver: SqlDriver): Promise<number> {
  const [row] = await driver.query('PRAGMA user_version', [])
  return Number(row?.user_version ?? 0)
}

/**
 * Brings a database up to this app's schema and returns its version. Each migration runs in
 * one transaction together with its version number, so a failure leaves the database at the
 * migration before it. A database written by a newer app is refused, not touched.
 */
export async function migrate(
  driver: SqlDriver,
  migrations: readonly (readonly string[])[] = MIGRATIONS
): Promise<number> {
  const current = await schemaVersion(driver)
  if (current > migrations.length) {
    throw new ConnectorError(
      'unknown',
      `The database is at version ${current}; this app knows up to ${migrations.length}`
    )
  }
  for (let version = current + 1; version <= migrations.length; version++) {
    await driver.batch([
      ...migrations[version - 1].map((sql) => ({ sql })),
      // PRAGMA takes no parameter; `version` is a number of ours.
      { sql: `PRAGMA user_version = ${version}` }
    ])
  }
  return migrations.length
}
