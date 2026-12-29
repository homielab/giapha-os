// A family's site says which database it has with the name of its newest migration
// (`public.schema_version()`), for example `20261228160000_schema_version_for_the_app`.
// The names start with a timestamp, so they compare as plain text.

/**
 * The oldest database the app works with: older ones lack what the app's screens read and
 * write. Raise it when a release starts to depend on a newer migration.
 */
export const APP_MIN_SCHEMA = '20261228160000_schema_version_for_the_app'

/** The newest migration this version of the code knows: the last file of docs/migrations. */
export const APP_KNOWN_SCHEMA =
  '20261229180000_username_accounts_by_administrators'

/**
 * `too_old`: the family's administrator has to upgrade the site first. `newer`: the site
 * has changes this app has never seen, so the app should be updated.
 */
export type SchemaStatus = 'ok' | 'too_old' | 'newer'

/** How a site's database compares with this app; a site that cannot say is too old. */
export function schemaStatus(version: string | null | undefined): SchemaStatus {
  if (!version || version < APP_MIN_SCHEMA) return 'too_old'
  return version > APP_KNOWN_SCHEMA ? 'newer' : 'ok'
}
