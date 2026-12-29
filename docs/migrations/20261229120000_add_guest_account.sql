-- One guest account the administrator turns on and off, for relatives who
-- only look: username "khach" (stored as khach@username.invalid), a password
-- the administrator chooses and shares. Several people use it at once, so:
--   * it only reads. Every table of the app gets policies that refuse a
--     guest's insert, update and delete, whatever other policies allow;
--   * nobody changes its password, address or role except through
--     set_guest_account (a password change made through the sign-in service
--     is quietly undone, so one guest cannot lock the others out);
--   * turning it off locks it, refuses new sign-ins and ends open sessions;
--     a session still open reads nothing, like any locked account.
-- Private details and anonymous merit names stay with administrators.
--
-- Additive only, no data removed:
--   * profiles.is_guest (false for every existing account);
--   * private.is_guest(), public.get_guest_account(),
--     public.set_guest_account(boolean, text) (administrators only);
--   * public.get_admin_users() leaves the guest account out: it is managed
--     with the two functions above;
--   * private.schema_version() names this file.
-- Safe to run more than once. A table added to public later needs the same
-- three "Guests cannot …" policies (see the loop below).

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS is_guest boolean NOT NULL DEFAULT false;

-- One guest account at most, and it never gets a role that writes.
CREATE UNIQUE INDEX IF NOT EXISTS profiles_one_guest_idx
  ON public.profiles (is_guest) WHERE is_guest;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'profiles_guest_is_member'
      AND conrelid = 'public.profiles'::regclass
  ) THEN
    ALTER TABLE public.profiles
      ADD CONSTRAINT profiles_guest_is_member
      CHECK (NOT is_guest OR role = 'member');
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION private.is_guest()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_guest
  );
$$;

REVOKE ALL ON FUNCTION private.is_guest() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION private.is_guest() TO authenticated;

-- Restrictive policies: they are ANDed with every other policy, so a guest
-- writes nowhere, also where members may (events, incense offerings).
DO $$
DECLARE
  v_table regclass;
BEGIN
  FOR v_table IN
    SELECT c.oid::regclass
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE c.relkind = 'r'
      AND c.relrowsecurity
      AND (n.nspname = 'public' OR (n.nspname = 'storage' AND c.relname = 'objects'))
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS "Guests cannot insert" ON %s', v_table);
    EXECUTE format('DROP POLICY IF EXISTS "Guests cannot update" ON %s', v_table);
    EXECUTE format('DROP POLICY IF EXISTS "Guests cannot delete" ON %s', v_table);
    EXECUTE format(
      'CREATE POLICY "Guests cannot insert" ON %s AS RESTRICTIVE FOR INSERT TO authenticated WITH CHECK (NOT private.is_guest())',
      v_table
    );
    EXECUTE format(
      'CREATE POLICY "Guests cannot update" ON %s AS RESTRICTIVE FOR UPDATE TO authenticated USING (NOT private.is_guest())',
      v_table
    );
    EXECUTE format(
      'CREATE POLICY "Guests cannot delete" ON %s AS RESTRICTIVE FOR DELETE TO authenticated USING (NOT private.is_guest())',
      v_table
    );
  END LOOP;
END;
$$;

-- The sign-in service lets any signed-in user change their own password,
-- e-mail and phone. For the guest account those changes are dropped; only
-- set_guest_account (which sets giapha.guest_change for its transaction)
-- gets through. Dropped rather than refused: the service also rewrites the
-- password hash by itself on a sign-in, which must keep working.
CREATE OR REPLACE FUNCTION private.protect_guest_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF current_setting('giapha.guest_change', true) = 'on' THEN
    RETURN NEW;
  END IF;
  IF EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = OLD.id AND p.is_guest) THEN
    NEW.email := OLD.email;
    NEW.encrypted_password := OLD.encrypted_password;
    NEW.phone := OLD.phone;
    NEW.banned_until := OLD.banned_until;
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION private.protect_guest_user() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS protect_guest_user ON auth.users;
CREATE TRIGGER protect_guest_user
  BEFORE UPDATE ON auth.users
  FOR EACH ROW EXECUTE FUNCTION private.protect_guest_user();

-- {"enabled": true | false}: whether the guest account can sign in now.
CREATE OR REPLACE FUNCTION private.get_guest_account()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NOT private.is_admin() THEN
    RAISE EXCEPTION 'Access denied.';
  END IF;
  RETURN jsonb_build_object(
    'enabled',
    EXISTS (SELECT 1 FROM public.profiles WHERE is_guest AND is_active)
  );
END;
$$;

-- On: creates the account the first time, afterwards unlocks it; the
-- password is set each time. Off: locks it and ends its sessions.
CREATE OR REPLACE FUNCTION private.set_guest_account(p_enabled boolean, p_password text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_email constant text := 'khach@username.invalid';
  v_id uuid;
BEGIN
  IF NOT private.is_admin() THEN
    RAISE EXCEPTION 'Access denied.';
  END IF;

  -- Two administrators pressing at once must not create two accounts.
  PERFORM pg_advisory_xact_lock(hashtext('giapha_os_guest_account'));
  PERFORM set_config('giapha.guest_change', 'on', true);

  SELECT id INTO v_id FROM public.profiles WHERE is_guest;

  IF NOT p_enabled THEN
    IF v_id IS NULL THEN
      RETURN;
    END IF;
    UPDATE public.profiles
    SET is_active = false, locked_at = COALESCE(locked_at, now())
    WHERE id = v_id;
    -- A date, not 'infinity': the sign-in service cannot read that value.
    UPDATE auth.users
    SET banned_until = now() + interval '100 years', updated_at = now()
    WHERE id = v_id;
    -- Refresh tokens go with their session. Without the right to delete
    -- them the lock above still hides every row from an open session.
    BEGIN
      DELETE FROM auth.sessions WHERE user_id = v_id;
    EXCEPTION WHEN insufficient_privilege OR undefined_table THEN
      NULL;
    END;
    RETURN;
  END IF;

  IF p_password IS NULL OR length(p_password) < 8 THEN
    RAISE EXCEPTION 'Password must be at least 8 characters.';
  END IF;

  IF v_id IS NULL THEN
    IF EXISTS (SELECT 1 FROM auth.users WHERE lower(email) = v_email) THEN
      RAISE EXCEPTION 'The guest username is taken.';
    END IF;

    v_id := gen_random_uuid();
    -- Same columns as admin_create_user: the token columns must be '' for
    -- the sign-in service, never NULL.
    INSERT INTO auth.users (
      id, instance_id, aud, role, email, encrypted_password,
      email_confirmed_at,
      confirmation_token, recovery_token, email_change_token_new,
      email_change_token_current, reauthentication_token, email_change,
      phone_change, phone_change_token,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at
    )
    VALUES (
      v_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
      v_email, extensions.crypt(p_password, extensions.gen_salt('bf')),
      now(),
      '', '', '', '', '', '', '', '',
      '{"provider":"email","providers":["email"]}', '{}', now(), now()
    );

    INSERT INTO public.profiles (id, role, is_active, is_guest, created_at, updated_at)
    VALUES (v_id, 'member', true, true, now(), now())
    ON CONFLICT (id) DO UPDATE
    SET role = 'member', is_active = true, is_guest = true, locked_at = NULL;
    RETURN;
  END IF;

  UPDATE auth.users
  SET encrypted_password = extensions.crypt(p_password, extensions.gen_salt('bf')),
      banned_until = NULL,
      updated_at = now()
  WHERE id = v_id;
  UPDATE public.profiles
  SET is_active = true, locked_at = NULL
  WHERE id = v_id;
END;
$$;

REVOKE ALL ON FUNCTION private.get_guest_account() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.set_guest_account(boolean, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION private.get_guest_account() TO authenticated;
GRANT EXECUTE ON FUNCTION private.set_guest_account(boolean, text) TO authenticated;

-- Invoker wrappers, like the other account functions: the private ones check
-- for an active administrator.
CREATE OR REPLACE FUNCTION public.get_guest_account()
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$ SELECT private.get_guest_account(); $$;

CREATE OR REPLACE FUNCTION public.set_guest_account(p_enabled boolean, p_password text DEFAULT NULL)
RETURNS void
LANGUAGE sql
SECURITY INVOKER
SET search_path = ''
AS $$ SELECT private.set_guest_account(p_enabled, p_password); $$;

REVOKE ALL ON FUNCTION public.get_guest_account() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.set_guest_account(boolean, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_guest_account() TO authenticated;
GRANT EXECUTE ON FUNCTION public.set_guest_account(boolean, text) TO authenticated;

-- The users list is for people's own accounts.
CREATE OR REPLACE FUNCTION public.get_admin_users()
RETURNS SETOF public.admin_user_data
LANGUAGE sql
SECURITY INVOKER
SET search_path = ''
AS $$
  SELECT u.*
  FROM private.get_admin_users() u
  WHERE NOT EXISTS (
    SELECT 1 FROM public.profiles p WHERE p.id = u.id AND p.is_guest
  );
$$;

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
    '20261229120000_add_guest_account' COLLATE "C"
  );
END;
$$;

-- Let PostgREST see the new functions right away.
NOTIFY pgrst, 'reload schema';
