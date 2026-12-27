-- The merit book of an ancestral hall (sổ công đức) and the bank account
-- contributions are sent to. A record book only: nothing here talks to a bank.
--   * ancestral_halls.merit_enabled: the book is shown (on by default).
--   * ancestral_halls.merit_account: the receiving account the page draws a
--     VietQR code from: {"bin", "account", "holder", "note"}; {} = none.
--   * hall_merit_entries: one contribution (members read, administrators
--     write).
--   * hall_merit_private: who gave an anonymous contribution (administrators
--     only).
--   * merge_persons: contributions of the merged member become the kept
--     member's.
--
-- Additive only: two columns with defaults and two new tables. No existing
-- row changes, and an app that does not know them keeps working. Safe to run
-- more than once. Needs 20261227120000_merge_persons_keeps_hall_links.sql.

ALTER TABLE public.ancestral_halls
  ADD COLUMN IF NOT EXISTS merit_enabled boolean NOT NULL DEFAULT true;
ALTER TABLE public.ancestral_halls
  ADD COLUMN IF NOT EXISTS merit_account jsonb NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(merit_account) = 'object' AND char_length(merit_account::text) <= 2000);

-- One contribution, typed in by an administrator. `person_id` is a plain id
-- like the hall's own (see 20261224120000_add_ancestral_halls.sql). An
-- anonymous entry carries no name here: who gave it is in hall_merit_private.
CREATE TABLE IF NOT EXISTS public.hall_merit_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  hall_id uuid NOT NULL REFERENCES public.ancestral_halls(id) ON DELETE CASCADE,
  contributor_name text NOT NULL DEFAULT '' CHECK (char_length(contributor_name) <= 200),
  person_id uuid,
  anonymous boolean NOT NULL DEFAULT false,
  -- Vietnamese đồng, whole numbers.
  amount bigint NOT NULL CHECK (amount BETWEEN 0 AND 1000000000000),
  contributed_on date NOT NULL,
  purpose text NOT NULL DEFAULT '' CHECK (char_length(purpose) <= 200),
  note text NOT NULL DEFAULT '' CHECK (char_length(note) <= 1000),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT hall_merit_entries_anonymous_has_no_name
    CHECK (NOT anonymous OR (contributor_name = '' AND person_id IS NULL))
);

CREATE INDEX IF NOT EXISTS hall_merit_entries_hall_day_idx
  ON public.hall_merit_entries (hall_id, contributed_on DESC);

ALTER TABLE public.hall_merit_entries ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Active users can view merit entries" ON public.hall_merit_entries;
CREATE POLICY "Active users can view merit entries"
ON public.hall_merit_entries FOR SELECT TO authenticated
USING (public.is_active_user());

DROP POLICY IF EXISTS "Admins can insert merit entries" ON public.hall_merit_entries;
CREATE POLICY "Admins can insert merit entries"
ON public.hall_merit_entries FOR INSERT TO authenticated
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can update merit entries" ON public.hall_merit_entries;
CREATE POLICY "Admins can update merit entries"
ON public.hall_merit_entries FOR UPDATE TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can delete merit entries" ON public.hall_merit_entries;
CREATE POLICY "Admins can delete merit entries"
ON public.hall_merit_entries FOR DELETE TO authenticated
USING (public.is_admin());

-- Who gave an anonymous contribution: administrators only, no policy lets a
-- member read it through the API.
CREATE TABLE IF NOT EXISTS public.hall_merit_private (
  entry_id uuid PRIMARY KEY REFERENCES public.hall_merit_entries(id) ON DELETE CASCADE,
  contributor_name text NOT NULL DEFAULT '' CHECK (char_length(contributor_name) <= 200),
  person_id uuid
);

ALTER TABLE public.hall_merit_private ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can view merit contributors" ON public.hall_merit_private;
CREATE POLICY "Admins can view merit contributors"
ON public.hall_merit_private FOR SELECT TO authenticated
USING (public.is_admin());

DROP POLICY IF EXISTS "Admins can insert merit contributors" ON public.hall_merit_private;
CREATE POLICY "Admins can insert merit contributors"
ON public.hall_merit_private FOR INSERT TO authenticated
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can update merit contributors" ON public.hall_merit_private;
CREATE POLICY "Admins can update merit contributors"
ON public.hall_merit_private FOR UPDATE TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can delete merit contributors" ON public.hall_merit_private;
CREATE POLICY "Admins can delete merit contributors"
ON public.hall_merit_private FOR DELETE TO authenticated
USING (public.is_admin());

REVOKE ALL ON public.hall_merit_entries FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.hall_merit_entries TO authenticated;
GRANT ALL ON public.hall_merit_entries TO service_role;

REVOKE ALL ON public.hall_merit_private FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.hall_merit_private TO authenticated;
GRANT ALL ON public.hall_merit_private TO service_role;

CREATE OR REPLACE FUNCTION private.merge_persons(keep_id uuid, drop_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  keep_row public.persons%ROWTYPE;
  drop_row public.persons%ROWTYPE;
  keep_private public.person_details_private%ROWTYPE;
  drop_private public.person_details_private%ROWTYPE;
  dropped_pair integer;
  dropped_duplicate integer;
  moved integer;
  person_fields integer := 0;
  details_fields integer := 0;
  new_other_names text;
  new_note text;
  names_added text[];
BEGIN
  IF NOT private.is_admin() THEN
    RAISE EXCEPTION 'Access denied.' USING ERRCODE = '42501';
  END IF;

  IF keep_id IS NULL OR drop_id IS NULL OR keep_id = drop_id THEN
    RAISE EXCEPTION 'Merge needs two different members.'
      USING ERRCODE = '22023';
  END IF;

  -- Lock both rows so a concurrent edit cannot land in the middle.
  SELECT * INTO keep_row FROM public.persons WHERE id = keep_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'The member to keep no longer exists.'
      USING ERRCODE = 'P0002';
  END IF;
  SELECT * INTO drop_row FROM public.persons WHERE id = drop_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'The member to merge no longer exists.'
      USING ERRCODE = 'P0002';
  END IF;

  -- 1. The relationship between the two members goes away: after the merge
  --    it would be a self-relationship.
  DELETE FROM public.relationships r
  WHERE (r.person_a = keep_id AND r.person_b = drop_id)
     OR (r.person_a = drop_id AND r.person_b = keep_id);
  GET DIAGNOSTICS dropped_pair = ROW_COUNT;

  -- 2. Relationships of the dropped member that the kept member already has
  --    are removed instead of moved. UNIQUE(person_a, person_b, type) is an
  --    ordered pair, so a marriage also matches the other way round.
  DELETE FROM public.relationships r
  WHERE (r.person_a = drop_id OR r.person_b = drop_id)
    AND EXISTS (
      SELECT 1
      FROM public.relationships k
      WHERE k.type = r.type
        AND (
          (k.person_a = CASE WHEN r.person_a = drop_id THEN keep_id ELSE r.person_a END
           AND k.person_b = CASE WHEN r.person_b = drop_id THEN keep_id ELSE r.person_b END)
          OR (r.type = 'marriage'
              AND k.person_a = CASE WHEN r.person_b = drop_id THEN keep_id ELSE r.person_b END
              AND k.person_b = CASE WHEN r.person_a = drop_id THEN keep_id ELSE r.person_a END)
        )
    );
  GET DIAGNOSTICS dropped_duplicate = ROW_COUNT;

  -- 3. The remaining relationships of the dropped member are re-pointed to
  --    the kept member.
  UPDATE public.relationships r
  SET person_a = CASE WHEN r.person_a = drop_id THEN keep_id ELSE r.person_a END,
      person_b = CASE WHEN r.person_b = drop_id THEN keep_id ELSE r.person_b END
  WHERE r.person_a = drop_id OR r.person_b = drop_id;
  GET DIAGNOSTICS moved = ROW_COUNT;

  -- 4. Private details: the kept member's values win, its empty fields take
  --    the dropped member's. A member without a row simply takes the other's.
  SELECT * INTO keep_private FROM public.person_details_private
  WHERE person_id = keep_id;
  SELECT * INTO drop_private FROM public.person_details_private
  WHERE person_id = drop_id;
  IF FOUND THEN
    IF keep_private.person_id IS NULL THEN
      UPDATE public.person_details_private
      SET person_id = keep_id, updated_at = now()
      WHERE person_id = drop_id;
    ELSE
      details_fields :=
        (CASE WHEN COALESCE(keep_private.phone_number, '') = ''
              AND COALESCE(drop_private.phone_number, '') <> '' THEN 1 ELSE 0 END)
        + (CASE WHEN COALESCE(keep_private.occupation, '') = ''
              AND COALESCE(drop_private.occupation, '') <> '' THEN 1 ELSE 0 END)
        + (CASE WHEN COALESCE(keep_private.current_residence, '') = ''
              AND COALESCE(drop_private.current_residence, '') <> '' THEN 1 ELSE 0 END);
      UPDATE public.person_details_private d
      SET phone_number = COALESCE(NULLIF(d.phone_number, ''), drop_private.phone_number),
          occupation = COALESCE(NULLIF(d.occupation, ''), drop_private.occupation),
          current_residence = COALESCE(NULLIF(d.current_residence, ''), drop_private.current_residence),
          updated_at = now()
      WHERE d.person_id = keep_id;
    END IF;
  END IF;

  -- 5. Empty columns of the kept member (burial place included) take the
  --    dropped member's values;
  --    a name that differs is remembered in other_names, notes are appended.
  names_added := ARRAY[]::text[];
  IF lower(drop_row.full_name) <> lower(keep_row.full_name) THEN
    names_added := names_added || drop_row.full_name;
  END IF;
  IF COALESCE(drop_row.other_names, '') <> '' THEN
    names_added := names_added ||
      ARRAY(SELECT trim(n)
            FROM unnest(string_to_array(drop_row.other_names, ',')) AS n
            WHERE COALESCE(trim(n), '') <> '');
  END IF;
  names_added := ARRAY(
    SELECT DISTINCT trim(n)
    FROM unnest(names_added) AS n
    WHERE COALESCE(trim(n), '') <> ''
      AND lower(trim(n)) <> lower(keep_row.full_name)
  );
  new_other_names := NULLIF(
    trim(
      BOTH ', ' FROM
      (SELECT string_agg(names.distinct_name, ', ')
       FROM (
         SELECT DISTINCT trim(x) AS distinct_name
         FROM unnest(
           string_to_array(COALESCE(keep_row.other_names, ''), ',') || names_added
         ) AS x
         WHERE COALESCE(trim(x), '') <> ''
       ) AS names
      )
    ), ''
  );
  IF new_other_names IS DISTINCT FROM keep_row.other_names THEN
    person_fields := person_fields + 1;
  END IF;

  new_note := CASE
    WHEN COALESCE(keep_row.note, '') = '' THEN NULLIF(drop_row.note, '')
    WHEN COALESCE(drop_row.note, '') = '' THEN keep_row.note
    ELSE keep_row.note || E'\n' || drop_row.note
  END;
  IF new_note IS DISTINCT FROM keep_row.note THEN
    person_fields := person_fields + 1;
  END IF;

  person_fields := person_fields
    + (CASE WHEN keep_row.birth_year IS NULL AND drop_row.birth_year IS NOT NULL THEN 1 ELSE 0 END)
    + (CASE WHEN keep_row.birth_month IS NULL AND drop_row.birth_month IS NOT NULL THEN 1 ELSE 0 END)
    + (CASE WHEN keep_row.birth_day IS NULL AND drop_row.birth_day IS NOT NULL THEN 1 ELSE 0 END)
    + (CASE WHEN keep_row.death_year IS NULL AND drop_row.death_year IS NOT NULL THEN 1 ELSE 0 END)
    + (CASE WHEN keep_row.death_month IS NULL AND drop_row.death_month IS NOT NULL THEN 1 ELSE 0 END)
    + (CASE WHEN keep_row.death_day IS NULL AND drop_row.death_day IS NOT NULL THEN 1 ELSE 0 END)
    + (CASE WHEN keep_row.death_lunar_year IS NULL AND drop_row.death_lunar_year IS NOT NULL THEN 1 ELSE 0 END)
    + (CASE WHEN keep_row.death_lunar_month IS NULL AND drop_row.death_lunar_month IS NOT NULL THEN 1 ELSE 0 END)
    + (CASE WHEN keep_row.death_lunar_day IS NULL AND drop_row.death_lunar_day IS NOT NULL THEN 1 ELSE 0 END)
    + (CASE WHEN keep_row.birth_order IS NULL AND drop_row.birth_order IS NOT NULL THEN 1 ELSE 0 END)
    + (CASE WHEN keep_row.generation IS NULL AND drop_row.generation IS NOT NULL THEN 1 ELSE 0 END)
    + (CASE WHEN keep_row.avatar_url IS NULL AND drop_row.avatar_url IS NOT NULL THEN 1 ELSE 0 END)
    + (CASE WHEN COALESCE(keep_row.burial_place, '') = ''
            AND COALESCE(drop_row.burial_place, '') <> '' THEN 1 ELSE 0 END)
    + (CASE WHEN NOT keep_row.is_deceased AND drop_row.is_deceased THEN 1 ELSE 0 END)
    + (CASE WHEN NOT keep_row.is_in_law AND drop_row.is_in_law THEN 1 ELSE 0 END);

  UPDATE public.persons p
  SET birth_year = COALESCE(p.birth_year, drop_row.birth_year),
      birth_month = COALESCE(p.birth_month, drop_row.birth_month),
      birth_day = COALESCE(p.birth_day, drop_row.birth_day),
      death_year = COALESCE(p.death_year, drop_row.death_year),
      death_month = COALESCE(p.death_month, drop_row.death_month),
      death_day = COALESCE(p.death_day, drop_row.death_day),
      death_lunar_year = COALESCE(p.death_lunar_year, drop_row.death_lunar_year),
      death_lunar_month = COALESCE(p.death_lunar_month, drop_row.death_lunar_month),
      death_lunar_day = COALESCE(p.death_lunar_day, drop_row.death_lunar_day),
      is_deceased = p.is_deceased OR drop_row.is_deceased,
      is_in_law = p.is_in_law OR drop_row.is_in_law,
      birth_order = COALESCE(p.birth_order, drop_row.birth_order),
      generation = COALESCE(p.generation, drop_row.generation),
      other_names = new_other_names,
      avatar_url = COALESCE(p.avatar_url, drop_row.avatar_url),
      burial_place = COALESCE(NULLIF(p.burial_place, ''), NULLIF(drop_row.burial_place, '')),
      note = new_note,
      updated_at = now()
  WHERE p.id = keep_id;

  -- 5b. Photos the dropped member is tagged in are tagged with the kept one
  -- (photos that already show both just lose the duplicate).
  INSERT INTO public.gallery_item_persons (gallery_item_id, person_id)
  SELECT t.gallery_item_id, keep_id
  FROM public.gallery_item_persons t
  WHERE t.person_id = drop_id
  ON CONFLICT DO NOTHING;

  -- 5c. Halls that name the dropped member name the kept one. Among the
  -- worshipped, the kept member stays once: the first entry.
  UPDATE public.ancestral_halls h
  SET head_person_id = CASE WHEN h.head_person_id = drop_id THEN keep_id ELSE h.head_person_id END,
      keeper_person_id = CASE WHEN h.keeper_person_id = drop_id THEN keep_id ELSE h.keeper_person_id END,
      worshipped = CASE
        WHEN h.worshipped @> jsonb_build_array(jsonb_build_object('personId', drop_id::text)) THEN (
          SELECT COALESCE(jsonb_agg(m.entry ORDER BY m.ord), '[]'::jsonb)
          FROM (
            SELECT e.ord,
                   CASE WHEN e.entry->>'personId' = drop_id::text
                        THEN jsonb_set(e.entry, '{personId}', to_jsonb(keep_id::text))
                        ELSE e.entry END AS entry,
                   row_number() OVER (
                     PARTITION BY e.entry->>'personId' IN (keep_id::text, drop_id::text)
                     ORDER BY e.ord
                   ) AS nth,
                   COALESCE(e.entry->>'personId' IN (keep_id::text, drop_id::text), false) AS is_kept
            FROM jsonb_array_elements(h.worshipped) WITH ORDINALITY AS e(entry, ord)
          ) m
          WHERE NOT m.is_kept OR m.nth = 1
        )
        ELSE h.worshipped
      END
  WHERE h.head_person_id = drop_id
     OR h.keeper_person_id = drop_id
     OR h.worshipped @> jsonb_build_array(jsonb_build_object('personId', drop_id::text));

  -- 5d. Contributions in the merit book given by the dropped member are the
  -- kept member's.
  UPDATE public.hall_merit_entries SET person_id = keep_id WHERE person_id = drop_id;
  UPDATE public.hall_merit_private SET person_id = keep_id WHERE person_id = drop_id;

  -- 6. The dropped member leaves; CASCADE clears the rest of its rows.
  DELETE FROM public.persons WHERE id = drop_id;

  RETURN jsonb_build_object(
    'relationships_moved', moved,
    'relationships_dropped', dropped_pair + dropped_duplicate,
    'details_fields_filled', details_fields,
    'person_fields_filled', person_fields
  );
END;
$$;

REVOKE ALL ON FUNCTION private.merge_persons(uuid, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION private.merge_persons(uuid, uuid) TO authenticated;

-- The newest migration this database has: this one, unless the upgrade page
-- recorded a newer one.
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
    '20261227180000_add_hall_merit_book' COLLATE "C"
  );
END;
$$;

REVOKE ALL ON FUNCTION private.schema_version() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION private.schema_version() TO authenticated;

NOTIFY pgrst, 'reload schema';
