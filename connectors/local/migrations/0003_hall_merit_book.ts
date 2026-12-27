// The merit book of an ancestral hall and the account contributions are sent to: twin of
// docs/migrations/20261227180000_add_hall_merit_book.sql, without the access rules (the
// device has one user). An anonymous entry carries no name; who gave it is in
// `hall_merit_private`.

const NOW = `(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`

const statements: readonly string[] = [
  `ALTER TABLE ancestral_halls
     ADD COLUMN merit_enabled INTEGER NOT NULL DEFAULT 1 CHECK (merit_enabled IN (0, 1))`,
  `ALTER TABLE ancestral_halls
     ADD COLUMN merit_account TEXT NOT NULL DEFAULT '{}'
       CHECK (json_type(merit_account) = 'object' AND length(merit_account) <= 2000)`,
  `
CREATE TABLE hall_merit_entries (
  id TEXT PRIMARY KEY NOT NULL,
  hall_id TEXT NOT NULL REFERENCES ancestral_halls (id) ON DELETE CASCADE,
  contributor_name TEXT NOT NULL DEFAULT '' CHECK (length(contributor_name) <= 200),
  person_id TEXT,
  anonymous INTEGER NOT NULL DEFAULT 0 CHECK (anonymous IN (0, 1)),
  amount INTEGER NOT NULL CHECK (amount BETWEEN 0 AND 1000000000000),
  contributed_on TEXT NOT NULL,
  purpose TEXT NOT NULL DEFAULT '' CHECK (length(purpose) <= 200),
  note TEXT NOT NULL DEFAULT '' CHECK (length(note) <= 1000),
  created_at TEXT NOT NULL DEFAULT ${NOW},
  CHECK (anonymous = 0 OR (contributor_name = '' AND person_id IS NULL))
) STRICT`,
  `CREATE INDEX hall_merit_entries_hall_day_idx ON hall_merit_entries (hall_id, contributed_on DESC)`,
  `
CREATE TABLE hall_merit_private (
  entry_id TEXT PRIMARY KEY NOT NULL
    REFERENCES hall_merit_entries (id) ON DELETE CASCADE,
  contributor_name TEXT NOT NULL DEFAULT '' CHECK (length(contributor_name) <= 200),
  person_id TEXT
) STRICT`
]

export default statements
