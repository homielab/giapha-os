// The rules the database enforces itself, twins of the Postgres triggers of docs/migrations
// 20261224180000_enforce_rules_in_database.sql. A refused write fails with `GPnnn: reason`,
// which connectors/local/errors.ts turns into the same `ConnectorError` as on Postgres:
//   GP001  the member still has relationships
//   GP002  incense is turned off for the hall
//   GP003  the user's incense at the hall is still burning (an hour)
//
// On Postgres the rules apply to the API roles only, so restoring a backup and merging two
// members (functions owned by the database owner) pass. SQLite has no roles: the triggers
// read the one row of `database_rules` instead, and connectors/local/procedures.ts switches
// it off and on again inside its batch, so a batch that fails leaves it on. A database
// without that row enforces the rules.
//
// `lit_at` is not set here (a SQLite trigger cannot change the row being inserted): the
// gateway always stores its own clock (`stampOnInsert` in core/schema.ts).

const ENFORCED = `COALESCE((SELECT enforced FROM database_rules WHERE id = 1), 1) = 1`

const statements: readonly string[] = [
  `
CREATE TABLE database_rules (
  id INTEGER PRIMARY KEY NOT NULL DEFAULT 1 CHECK (id = 1),
  enforced INTEGER NOT NULL DEFAULT 1 CHECK (enforced IN (0, 1))
) STRICT`,
  `INSERT INTO database_rules (id, enforced) VALUES (1, 1)`,
  `
CREATE TRIGGER persons_keep_with_relationships BEFORE DELETE ON persons
FOR EACH ROW WHEN ${ENFORCED} AND EXISTS (
  SELECT 1 FROM relationships r WHERE r.person_a = OLD.id OR r.person_b = OLD.id
)
BEGIN
  SELECT RAISE(ABORT, 'GP001: This member still has relationships. Remove them first.');
END`,
  `
CREATE TRIGGER hall_incense_offerings_check BEFORE INSERT ON hall_incense_offerings
FOR EACH ROW WHEN ${ENFORCED}
BEGIN
  SELECT RAISE(ABORT, 'GP002: Incense offerings are turned off for this hall.')
  WHERE (SELECT h.incense_enabled FROM ancestral_halls h WHERE h.id = NEW.hall_id) = 0;
  SELECT RAISE(ABORT, 'GP003: Incense offered within the last hour is still burning.')
  WHERE EXISTS (
    SELECT 1 FROM hall_incense_offerings o
    WHERE o.hall_id = NEW.hall_id
      AND o.user_id = NEW.user_id
      AND o.lit_at > strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-1 hour')
  );
END`
]

export default statements
