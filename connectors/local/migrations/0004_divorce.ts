// A marriage that ended in a divorce: twin of docs/migrations/20261230210000_add_divorce.sql.
// The check sits on the last column added and reads the others: SQLite cannot add one to an
// existing table.

const statements: readonly string[] = [
  `ALTER TABLE relationships
     ADD COLUMN divorced INTEGER NOT NULL DEFAULT 0 CHECK (divorced IN (0, 1))`,
  `ALTER TABLE relationships
     ADD COLUMN divorce_year INTEGER CHECK (
       (divorced = 0 AND divorce_year IS NULL)
       OR (type = 'marriage' AND divorced = 1
           AND (divorce_year IS NULL OR divorce_year BETWEEN 1 AND 9999))
     )`
]

export default statements
