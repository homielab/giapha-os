import { LOCAL_USER_ID } from '@/core'

// The tables of the web version as they stood at docs/migrations
// 20261224180000_enforce_rules_in_database.sql, without the accounts: the device has one user.
//
// SQLite stores UUIDs, timestamps (UTC, ISO 8601 with milliseconds), days (YYYY-MM-DD) and
// JSON as text, and booleans as 0 and 1. The gateway sets ids, defaults and `updated_at`
// itself; the defaults and triggers here keep rows written by plain SQL in the same shape.

const NOW = `(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`
const USER = `'${LOCAL_USER_ID}'`

/** Moves `updated_at` on an update that did not set it, as handle_updated_at() does on Postgres. */
const touch = (table: string, key: string) => `
CREATE TRIGGER ${table}_updated_at AFTER UPDATE ON ${table}
FOR EACH ROW WHEN NEW.updated_at IS OLD.updated_at
BEGIN
  UPDATE ${table} SET updated_at = ${NOW} WHERE ${key} = NEW.${key};
END`

const statements: readonly string[] = [
  `
CREATE TABLE persons (
  id TEXT PRIMARY KEY NOT NULL,
  full_name TEXT NOT NULL,
  gender TEXT NOT NULL CHECK (gender IN ('male', 'female', 'other')),
  birth_year INTEGER,
  birth_month INTEGER,
  birth_day INTEGER,
  death_year INTEGER,
  death_month INTEGER,
  death_day INTEGER,
  death_lunar_year INTEGER,
  death_lunar_month INTEGER,
  death_lunar_day INTEGER,
  is_deceased INTEGER NOT NULL DEFAULT 0 CHECK (is_deceased IN (0, 1)),
  is_in_law INTEGER NOT NULL DEFAULT 0 CHECK (is_in_law IN (0, 1)),
  birth_order INTEGER,
  generation INTEGER,
  other_names TEXT,
  avatar_url TEXT,
  note TEXT,
  burial_place TEXT,
  created_at TEXT NOT NULL DEFAULT ${NOW},
  updated_at TEXT NOT NULL DEFAULT ${NOW}
) STRICT`,
  touch('persons', 'id'),
  `
CREATE TABLE person_details_private (
  person_id TEXT PRIMARY KEY NOT NULL REFERENCES persons (id) ON DELETE CASCADE,
  phone_number TEXT,
  occupation TEXT,
  current_residence TEXT,
  created_at TEXT NOT NULL DEFAULT ${NOW},
  updated_at TEXT NOT NULL DEFAULT ${NOW}
) STRICT`,
  touch('person_details_private', 'person_id'),
  `
CREATE TABLE relationships (
  id TEXT PRIMARY KEY NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('marriage', 'biological_child', 'adopted_child')),
  person_a TEXT NOT NULL REFERENCES persons (id) ON DELETE CASCADE,
  person_b TEXT NOT NULL REFERENCES persons (id) ON DELETE CASCADE,
  note TEXT,
  created_at TEXT NOT NULL DEFAULT ${NOW},
  updated_at TEXT NOT NULL DEFAULT ${NOW},
  CONSTRAINT no_self_relationship CHECK (person_a <> person_b),
  UNIQUE (person_a, person_b, type)
) STRICT`,
  touch('relationships', 'id'),
  `CREATE INDEX idx_relationships_person_a ON relationships (person_a)`,
  `CREATE INDEX idx_relationships_person_b ON relationships (person_b)`,
  `
CREATE TABLE custom_events (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  content TEXT,
  event_date TEXT NOT NULL,
  location TEXT,
  recurrence TEXT NOT NULL DEFAULT 'none'
    CHECK (recurrence IN ('none', 'yearly_solar', 'yearly_lunar')),
  created_by TEXT DEFAULT ${USER},
  created_at TEXT NOT NULL DEFAULT ${NOW},
  updated_at TEXT NOT NULL DEFAULT ${NOW}
) STRICT`,
  touch('custom_events', 'id'),
  `CREATE INDEX idx_custom_events_date ON custom_events (event_date)`,
  `
CREATE TABLE ancestral_halls (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL CHECK (length(name) BETWEEN 1 AND 200),
  formal_name TEXT NOT NULL DEFAULT '' CHECK (length(formal_name) <= 200),
  han_name TEXT NOT NULL DEFAULT '' CHECK (length(han_name) <= 40),
  kind TEXT NOT NULL DEFAULT 'main' CHECK (kind IN ('main', 'branch', 'family')),
  address TEXT NOT NULL DEFAULT '' CHECK (length(address) <= 500),
  map_url TEXT NOT NULL DEFAULT '' CHECK (length(map_url) <= 1000),
  built_year INTEGER CHECK (built_year BETWEEN 1 AND 9999),
  facing TEXT NOT NULL DEFAULT '' CHECK (length(facing) <= 100),
  architecture TEXT NOT NULL DEFAULT '' CHECK (length(architecture) <= 500),
  introduction TEXT NOT NULL DEFAULT '' CHECK (length(introduction) <= 20000),
  head_person_id TEXT,
  head_name TEXT NOT NULL DEFAULT '' CHECK (length(head_name) <= 200),
  keeper_person_id TEXT,
  keeper_name TEXT NOT NULL DEFAULT '' CHECK (length(keeper_name) <= 200),
  keeper_contact TEXT NOT NULL DEFAULT '' CHECK (length(keeper_contact) <= 200),
  incense_enabled INTEGER NOT NULL DEFAULT 1 CHECK (incense_enabled IN (0, 1)),
  milestones TEXT NOT NULL DEFAULT '[]'
    CHECK (json_type(milestones) = 'array' AND length(milestones) <= 60000),
  worshipped TEXT NOT NULL DEFAULT '[]'
    CHECK (json_type(worshipped) = 'array' AND length(worshipped) <= 60000),
  inscriptions TEXT NOT NULL DEFAULT '[]'
    CHECK (json_type(inscriptions) = 'array' AND length(inscriptions) <= 60000),
  ceremonies TEXT NOT NULL DEFAULT '[]'
    CHECK (json_type(ceremonies) = 'array' AND length(ceremonies) <= 60000),
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT ${NOW}
) STRICT`,
  `
CREATE TABLE gallery_items (
  id TEXT PRIMARY KEY NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  image_url TEXT NOT NULL,
  event_date TEXT,
  created_at TEXT NOT NULL DEFAULT ${NOW},
  created_by TEXT,
  hall_id TEXT REFERENCES ancestral_halls (id) ON DELETE SET NULL
) STRICT`,
  `CREATE INDEX gallery_items_hall_id_idx ON gallery_items (hall_id) WHERE hall_id IS NOT NULL`,
  `
CREATE TABLE gallery_item_persons (
  gallery_item_id TEXT NOT NULL REFERENCES gallery_items (id) ON DELETE CASCADE,
  person_id TEXT NOT NULL REFERENCES persons (id) ON DELETE CASCADE,
  PRIMARY KEY (gallery_item_id, person_id)
) STRICT`,
  `CREATE INDEX gallery_item_persons_person_id_idx ON gallery_item_persons (person_id)`,
  `
CREATE TABLE family_settings (
  id INTEGER PRIMARY KEY NOT NULL DEFAULT 1 CHECK (id = 1),
  introduction TEXT NOT NULL DEFAULT '' CHECK (length(introduction) <= 20000),
  kinship_terms TEXT NOT NULL DEFAULT '{}' CHECK (json_type(kinship_terms) = 'object')
) STRICT`,
  `INSERT INTO family_settings (id) VALUES (1)`,
  `
CREATE TABLE hall_incense_offerings (
  id TEXT PRIMARY KEY NOT NULL,
  hall_id TEXT NOT NULL REFERENCES ancestral_halls (id) ON DELETE CASCADE,
  user_id TEXT NOT NULL DEFAULT ${USER},
  offered_by TEXT NOT NULL CHECK (length(offered_by) BETWEEN 1 AND 200),
  occasion TEXT NOT NULL DEFAULT '' CHECK (length(occasion) <= 200),
  lit_at TEXT NOT NULL DEFAULT ${NOW}
) STRICT`,
  `CREATE INDEX hall_incense_offerings_hall_lit_idx ON hall_incense_offerings (hall_id, lit_at DESC)`,
  `
CREATE TABLE hall_incense_prayers (
  offering_id TEXT PRIMARY KEY NOT NULL
    REFERENCES hall_incense_offerings (id) ON DELETE CASCADE,
  user_id TEXT NOT NULL DEFAULT ${USER},
  prayer TEXT NOT NULL CHECK (length(prayer) BETWEEN 1 AND 500)
) STRICT`
]

export default statements
