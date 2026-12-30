import initial from './0001_initial'
import enforceRules from './0002_enforce_rules'
import hallMeritBook from './0003_hall_merit_book'
import divorce from './0004_divorce'

/**
 * One change to the SQLite database: its statements, run in one transaction.
 *
 * SQLite cannot change or drop a constraint, so such a change rebuilds the table: create
 * `new_<table>` in its final shape, copy the rows, `DROP TABLE <table>`, `ALTER TABLE
 * new_<table> RENAME TO <table>`, then create again its indexes and triggers (they went
 * with the dropped table). Write it as `{ rebuild: [...] }`, never as a plain list: in a
 * plain migration dropping a table that others refer to deletes their rows (`ON DELETE
 * CASCADE`) or empties their references (`SET NULL`). A rebuild runs with foreign keys
 * switched off and is kept only when no reference is broken at its end. Create the new
 * table under the new name and rename it last, in that order: renaming the old table away
 * first would make the other tables refer to the old one. A view, or a trigger of another
 * table, that names the rebuilt table: drop it before the `DROP TABLE` and create it again
 * after the rename, or the rename fails ("error in view …") wherever SQLite checks them
 * (`legacy_alter_table` off, its default; the SQLite of bun on macOS has it on).
 */
export type Migration = readonly string[] | { rebuild: readonly string[] }

/**
 * Every change to the SQLite database, oldest first. The number of a migration is its place
 * in this list, and a database remembers the last one it ran in `PRAGMA user_version`: add
 * a file and append it, never edit or reorder one that was released.
 */
export const MIGRATIONS: readonly Migration[] = [
  initial,
  enforceRules,
  hallMeritBook,
  divorce
]
