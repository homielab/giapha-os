/**
 * The business rules a data source enforces itself, as `ConnectorError.rule` names them
 * (Supabase: docs/migrations/20261224180000_enforce_rules_in_database.sql; SQLite:
 * connectors/local/migrations/0002_enforce_rules.ts). connectors/contract/rules.test.ts
 * runs the same writes on both: a new rule gets a trigger on each and a case there.
 */
export const MEMBER_HAS_RELATIONSHIPS = 'GP001'
export const INCENSE_DISABLED = 'GP002'
export const INCENSE_STILL_BURNING = 'GP003'
