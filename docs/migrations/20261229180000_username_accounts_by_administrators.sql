-- Username accounts (stored as <username>@username.invalid) are made by an
-- administrator on the Users page. The sign-up form refuses such an address,
-- but the sign-in service itself accepted it from anyone who called it
-- directly, and the administrator then saw a pending account that looked
-- like one of their own. The database now refuses it:
--   * a new account, or a change of an account's address, ending in
--     @username.invalid goes through only in a request made by an
--     administrator (create a user, turn the guest account on);
--   * everything else about accounts is untouched: existing username
--     accounts sign in as before, e-mail sign-ups work as before.
--
-- Adds one trigger on auth.users and updates private.schema_version().
-- No table or row changes. Safe to run more than once.

CREATE OR REPLACE FUNCTION private.protect_username_accounts()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  -- No address at all (a phone or anonymous account) is not a username.
  IF NEW.email IS NULL OR lower(NEW.email) NOT LIKE '%@username.invalid' THEN
    RETURN NEW;
  END IF;
  -- The sign-in service rewrites the row on every sign-in: an address that
  -- stays the same is not a new username.
  IF TG_OP = 'UPDATE' AND lower(OLD.email) = lower(NEW.email) THEN
    RETURN NEW;
  END IF;
  -- The administrator's functions run inside the administrator's request;
  -- the sign-in service has no signed-in user of its own.
  IF private.is_admin() THEN
    RETURN NEW;
  END IF;
  RAISE EXCEPTION 'Username accounts are created by an administrator.'
    USING ERRCODE = 'check_violation';
END;
$$;

REVOKE ALL ON FUNCTION private.protect_username_accounts() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS protect_username_accounts ON auth.users;
CREATE TRIGGER protect_username_accounts
  BEFORE INSERT OR UPDATE ON auth.users
  FOR EACH ROW EXECUTE FUNCTION private.protect_username_accounts();

-- This file is now the newest one a hand-installed database can have.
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
    '20261229180000_username_accounts_by_administrators' COLLATE "C"
  );
END;
$$;
