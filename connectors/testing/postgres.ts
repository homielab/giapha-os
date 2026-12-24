import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'

import { PGlite } from '@electric-sql/pglite'
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto'

// The Postgres side of the tests that compare both databases: docs/schema.sql and every
// docs/migrations file, loaded into PGlite (Postgres compiled to WebAssembly, in memory).
// Tests only: PGlite is a devDependency and never part of the app.

// What docs/schema.sql expects from Supabase and a plain Postgres lacks: its roles, the
// `extensions` schema, the accounts table with the columns the SQL reads, the signed-in
// user of a request, and the storage tables the file policies are written on.
const SUPABASE_STUB = `
  CREATE ROLE anon NOLOGIN;
  CREATE ROLE authenticated NOLOGIN;
  CREATE ROLE service_role NOLOGIN BYPASSRLS;
  CREATE SCHEMA extensions;
  GRANT USAGE ON SCHEMA extensions TO anon, authenticated, service_role;

  CREATE SCHEMA auth;
  GRANT USAGE ON SCHEMA auth TO anon, authenticated, service_role;
  CREATE TABLE auth.users (
    instance_id uuid,
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    aud text,
    role text,
    email text UNIQUE,
    encrypted_password text,
    email_confirmed_at timestamptz,
    confirmed_at timestamptz,
    last_sign_in_at timestamptz,
    banned_until timestamptz,
    raw_app_meta_data jsonb,
    raw_user_meta_data jsonb,
    confirmation_token text,
    recovery_token text,
    email_change text,
    email_change_token_new text,
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now()
  );
  CREATE TABLE auth.identities (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    provider_id text,
    user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
    identity_data jsonb,
    provider text,
    last_sign_in_at timestamptz,
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now()
  );
  CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$
    SELECT COALESCE(
      NULLIF(current_setting('request.jwt.claim.sub', true), ''),
      NULLIF(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub'
    )::uuid
  $$;

  CREATE SCHEMA storage;
  GRANT USAGE ON SCHEMA storage TO anon, authenticated, service_role;
  CREATE TABLE storage.buckets (
    id text PRIMARY KEY,
    name text NOT NULL,
    public boolean DEFAULT false,
    file_size_limit bigint,
    allowed_mime_types text[]
  );
  CREATE TABLE storage.objects (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    bucket_id text REFERENCES storage.buckets(id),
    name text,
    owner uuid
  );
  ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;
  CREATE FUNCTION storage.foldername(name text) RETURNS text[] LANGUAGE sql IMMUTABLE AS $$
    SELECT (string_to_array(name, '/'))[1 : array_length(string_to_array(name, '/'), 1) - 1]
  $$;
`

const DOCS = path.join(import.meta.dir, '..', '..', 'docs')

/** The Postgres files in the order the setup and upgrade pages run them. */
export async function postgresSchemaFiles(): Promise<string[]> {
  const migrations = path.join(DOCS, 'migrations')
  const names = (await readdir(migrations)).filter((n) => n.endsWith('.sql'))
  return [
    path.join(DOCS, 'schema.sql'),
    ...names.sort().map((name) => path.join(migrations, name))
  ]
}

/** A new in-memory Postgres with the whole schema of the web version; `close()` it after use. */
export async function openPostgres(): Promise<PGlite> {
  const db = await PGlite.create({ extensions: { pgcrypto } })
  await db.exec(SUPABASE_STUB)
  for (const file of await postgresSchemaFiles()) {
    try {
      await db.exec(await readFile(file, 'utf8'))
    } catch (error) {
      await db.close()
      throw new Error(`${path.relative(DOCS, file)}: ${String(error)}`, {
        cause: error
      })
    }
  }
  return db
}
