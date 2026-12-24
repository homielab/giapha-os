/**
 * SQLSTATE codes of the rules the database enforces itself (see
 * docs/migrations/20261224180000_enforce_rules_in_database.sql). A database
 * without that migration never answers them; the app's own checks still run.
 */
export const MEMBER_HAS_RELATIONSHIPS = 'GP001'
export const INCENSE_DISABLED = 'GP002'
export const INCENSE_STILL_BURNING = 'GP003'

/** True when `error` is a database error with this SQLSTATE. */
export function hasErrorCode(error: unknown, code: string): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    (error as { code?: unknown }).code === code
  )
}
