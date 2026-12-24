import initial from './0001_initial'

/**
 * Every change to the SQLite database, oldest first. The number of a migration is its place
 * in this list, and a database remembers the last one it ran in `PRAGMA user_version`: add
 * a file and append it, never edit or reorder one that was released.
 */
export const MIGRATIONS: readonly (readonly string[])[] = [initial]
