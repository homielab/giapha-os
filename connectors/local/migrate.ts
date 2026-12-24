import { ConnectorError } from '../errors'
import { BatchChangesError, type SqlDriver, type SqlStatement } from './driver'
import { MIGRATIONS, type Migration } from './migrations'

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
  migrations: readonly Migration[] = MIGRATIONS
): Promise<number> {
  const current = await schemaVersion(driver)
  if (current > migrations.length) {
    throw new ConnectorError(
      'unknown',
      `The database is at version ${current}; this app knows up to ${migrations.length}`
    )
  }
  for (let version = current + 1; version <= migrations.length; version++) {
    const migration = migrations[version - 1]
    // PRAGMA takes no parameter; `version` is a number of ours.
    const done = { sql: `PRAGMA user_version = ${version}` }
    if ('rebuild' in migration) {
      await rebuild(driver, version, migration.rebuild, done)
    } else {
      await driver.batch([...migration.map((sql) => ({ sql })), done])
    }
  }
  return migrations.length
}

const foreignKeys = async (driver: SqlDriver) =>
  Number((await driver.query('PRAGMA foreign_keys', []))[0]?.foreign_keys)

/** Holds the broken references a rebuild left, for the moment it takes to count them. */
const BROKEN = 'migration_broken_references'

/**
 * Runs a migration that drops and recreates tables. Foreign keys are off meanwhile, so the
 * rows referring to a dropped table are left alone; the switch works only outside a
 * transaction, hence around the batch. The batch ends by listing the references that point
 * at nothing: one of them undoes the whole migration.
 */
async function rebuild(
  driver: SqlDriver,
  version: number,
  statements: readonly string[],
  done: SqlStatement
): Promise<void> {
  await driver.query('PRAGMA foreign_keys = OFF', [])
  let failure: { error: unknown } | undefined
  try {
    // A driver that runs the batch on another connection would cascade all the same.
    if ((await foreignKeys(driver)) !== 0) {
      throw new ConnectorError(
        'unknown',
        `Migration ${version} rebuilds tables, but foreign keys cannot be switched off`
      )
    }
    const check = statements.length + 1
    try {
      await driver.batch([
        ...statements.map((sql) => ({ sql })),
        { sql: `CREATE TABLE ${BROKEN} (child TEXT)` },
        {
          sql: `INSERT INTO ${BROKEN} SELECT "table" FROM pragma_foreign_key_check`,
          changes: 0
        },
        { sql: `DROP TABLE ${BROKEN}` },
        done
      ])
    } catch (error) {
      if (error instanceof BatchChangesError && error.index === check) {
        throw new ConnectorError(
          'unknown',
          `Migration ${version} would leave ${error.actual} broken references; nothing was changed`,
          { cause: error }
        )
      }
      throw error
    }
  } catch (error) {
    failure = { error }
  }

  // Switched on again whatever happened, and checked: a database left without them would
  // let every later write break a reference.
  let on = false
  let switching: unknown
  try {
    await driver.query('PRAGMA foreign_keys = ON', [])
    on = (await foreignKeys(driver)) === 1
  } catch (error) {
    switching = error
  }
  if (on) {
    if (failure) throw failure.error
    return
  }
  // The migration's own error is not lost behind this one.
  const own = failure
    ? ` The migration itself failed: ${failure.error instanceof Error ? failure.error.message : String(failure.error)}`
    : ''
  throw new ConnectorError(
    'unknown',
    `Foreign keys stayed off after migration ${version}.${own}`,
    { cause: failure?.error ?? switching }
  )
}
