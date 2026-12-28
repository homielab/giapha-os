-- The app (desktop, mobile) connects to a family's site from the outside. Before
-- anyone signs in it has to know whether this database is one it can work
-- with, so public.schema_version() now answers without a session too.
--
-- What it gives away: the file name of the newest migration this database
-- has, nothing else. The site's code is public, so that says no more than
-- "this site is up to date" or "it is not".
--
-- public.schema_version() becomes SECURITY DEFINER on purpose: the anon role
-- has no access to the private schema and must not get any. The function
-- takes no input and only calls private.schema_version().
--
-- Replaces two functions; no table or row changes. Safe to run more than once.

CREATE OR REPLACE FUNCTION private.schema_version()
RETURNS text
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_recorded text;
BEGIN
  IF to_regclass('public.app_migrations') IS NOT NULL THEN
    SELECT max(substring(m.migration_id FROM '([^/]+)\.sql$') COLLATE "C")
    INTO v_recorded
    FROM public.app_migrations m
    WHERE m.migration_id LIKE 'docs/migrations/%';
  END IF;

  RETURN greatest(
    v_recorded COLLATE "C",
    '20261228160000_schema_version_for_the_app' COLLATE "C"
  );
END;
$$;

REVOKE ALL ON FUNCTION private.schema_version() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION private.schema_version() TO authenticated;

CREATE OR REPLACE FUNCTION public.schema_version()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$ SELECT private.schema_version(); $$;

REVOKE ALL ON FUNCTION public.schema_version() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.schema_version() TO anon, authenticated;

-- Let PostgREST see the change right away.
NOTIFY pgrst, 'reload schema';
