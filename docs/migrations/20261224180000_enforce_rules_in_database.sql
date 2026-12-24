-- Two rules the app checked only on its server now hold in the database, for
-- every request made with a member's own token, and the app can read which
-- schema a database is on:
--   * Incense offerings: refused when the hall has incense turned off, at
--     most one per member and hall while the last one still burns (an hour),
--     and `lit_at` is always the database's clock.
--   * A member who still has relationships cannot be deleted. Before, the
--     delete went through and the relationships were removed with it.
--   * public.schema_version(): the newest migration this database has.
--
-- Additive only: two triggers and one function. No table or row changes, and
-- an app that does not know them keeps working. Safe to run more than once.
--
-- The rules apply to the API roles only. Restoring a backup and merging two
-- members run inside functions owned by the database owner, and the seed and
-- the SQL editor run as the owner too: those are not checked.
--
-- Errors carry their own SQLSTATE so the app can tell them apart:
--   GP001  the member still has relationships
--   GP002  incense is turned off for the hall
--   GP003  the member's incense at the hall is still burning

CREATE OR REPLACE FUNCTION private.check_incense_offering()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_enabled boolean;
BEGIN
  IF current_user NOT IN ('authenticated', 'anon') THEN
    RETURN NEW;
  END IF;

  NEW.lit_at := now();

  -- A member who may not read the hall gets no answer here: row-level
  -- security refuses the insert right after.
  SELECT h.incense_enabled INTO v_enabled
  FROM public.ancestral_halls h
  WHERE h.id = NEW.hall_id;

  IF v_enabled = false THEN
    RAISE EXCEPTION 'Incense offerings are turned off for this hall.'
      USING ERRCODE = 'GP002';
  END IF;

  -- Two offerings sent together wait for each other, so the second one
  -- sees the first.
  PERFORM pg_advisory_xact_lock(
    hashtextextended('hall_incense:' || NEW.user_id::text || ':' || NEW.hall_id::text, 0)
  );

  IF EXISTS (
    SELECT 1 FROM public.hall_incense_offerings o
    WHERE o.hall_id = NEW.hall_id
      AND o.user_id = NEW.user_id
      AND o.lit_at > now() - interval '1 hour'
  ) THEN
    RAISE EXCEPTION 'Incense offered within the last hour is still burning.'
      USING ERRCODE = 'GP003';
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION private.check_incense_offering() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS tr_hall_incense_offerings_check ON public.hall_incense_offerings;
CREATE TRIGGER tr_hall_incense_offerings_check
  BEFORE INSERT ON public.hall_incense_offerings
  FOR EACH ROW EXECUTE FUNCTION private.check_incense_offering();

CREATE OR REPLACE FUNCTION private.keep_member_with_relationships()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
BEGIN
  IF current_user IN ('authenticated', 'anon') AND EXISTS (
    SELECT 1 FROM public.relationships r
    WHERE r.person_a = OLD.id OR r.person_b = OLD.id
  ) THEN
    RAISE EXCEPTION 'This member still has relationships. Remove them first.'
      USING ERRCODE = 'GP001';
  END IF;
  RETURN OLD;
END;
$$;

REVOKE ALL ON FUNCTION private.keep_member_with_relationships() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS tr_persons_keep_with_relationships ON public.persons;
CREATE TRIGGER tr_persons_keep_with_relationships
  BEFORE DELETE ON public.persons
  FOR EACH ROW EXECUTE FUNCTION private.keep_member_with_relationships();

-- The newest migration this database has, as its file name without ".sql"
-- (for example '20261224180000_enforce_rules_in_database'): names sort by
-- their timestamp, so two versions compare as text. Migrations run from the
-- upgrade page are recorded in app_migrations, which clients cannot read;
-- a database set up by hand has no such record and answers this migration.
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
    '20261224180000_enforce_rules_in_database' COLLATE "C"
  );
END;
$$;

REVOKE ALL ON FUNCTION private.schema_version() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION private.schema_version() TO authenticated;

CREATE OR REPLACE FUNCTION public.schema_version()
RETURNS text
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$ SELECT private.schema_version(); $$;

REVOKE ALL ON FUNCTION public.schema_version() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.schema_version() TO authenticated;

-- Let PostgREST see the new function right away.
NOTIFY pgrst, 'reload schema';
