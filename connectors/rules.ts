/**
 * The business rules a data source enforces itself, as `ConnectorError.rule` names them
 * (on Supabase: docs/migrations/20261224180000_enforce_rules_in_database.sql). A database
 * without them never answers these; the app's own checks still run.
 */
export const MEMBER_HAS_RELATIONSHIPS = 'GP001'
export const INCENSE_DISABLED = 'GP002'
export const INCENSE_STILL_BURNING = 'GP003'
