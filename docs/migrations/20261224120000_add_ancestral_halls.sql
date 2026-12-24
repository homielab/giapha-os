-- The family's ancestral hall (nhà thờ họ, từ đường) and the incense offered
-- there online:
--   * ancestral_halls: one row per hall. The interface shows the first one;
--     the table already takes a main hall and branch halls.
--   * hall_incense_offerings: who offered incense and when (members read).
--   * hall_incense_prayers: the prayer written with an offering, read only by
--     its writer.
--   * gallery_items.hall_id: photos of the hall.
--
-- Additive only: new tables and one nullable column. No existing row changes,
-- and an app that does not know them keeps working. Safe to run more than once.
--
-- Members in a hall (head, keeper, the people worshipped) are kept as plain
-- ids, not foreign keys: restoring a backup deletes and re-creates every
-- member with the same id, which would clear or cascade a foreign key. The
-- app shows the stored name when an id no longer exists.

CREATE TABLE IF NOT EXISTS public.ancestral_halls (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 200),
  formal_name text NOT NULL DEFAULT '' CHECK (char_length(formal_name) <= 200),
  han_name text NOT NULL DEFAULT '' CHECK (char_length(han_name) <= 40),
  kind text NOT NULL DEFAULT 'main' CHECK (kind IN ('main', 'branch', 'family')),
  address text NOT NULL DEFAULT '' CHECK (char_length(address) <= 500),
  map_url text NOT NULL DEFAULT '' CHECK (char_length(map_url) <= 1000),
  built_year integer CHECK (built_year BETWEEN 1 AND 9999),
  facing text NOT NULL DEFAULT '' CHECK (char_length(facing) <= 100),
  architecture text NOT NULL DEFAULT '' CHECK (char_length(architecture) <= 500),
  introduction text NOT NULL DEFAULT '' CHECK (char_length(introduction) <= 20000),
  head_person_id uuid,
  head_name text NOT NULL DEFAULT '' CHECK (char_length(head_name) <= 200),
  keeper_person_id uuid,
  keeper_name text NOT NULL DEFAULT '' CHECK (char_length(keeper_name) <= 200),
  keeper_contact text NOT NULL DEFAULT '' CHECK (char_length(keeper_contact) <= 200),
  incense_enabled boolean NOT NULL DEFAULT true,
  -- Lists edited as a whole with the hall; the app validates their items.
  milestones jsonb NOT NULL DEFAULT '[]'::jsonb
    CHECK (jsonb_typeof(milestones) = 'array' AND char_length(milestones::text) <= 60000),
  worshipped jsonb NOT NULL DEFAULT '[]'::jsonb
    CHECK (jsonb_typeof(worshipped) = 'array' AND char_length(worshipped::text) <= 60000),
  inscriptions jsonb NOT NULL DEFAULT '[]'::jsonb
    CHECK (jsonb_typeof(inscriptions) = 'array' AND char_length(inscriptions::text) <= 60000),
  ceremonies jsonb NOT NULL DEFAULT '[]'::jsonb
    CHECK (jsonb_typeof(ceremonies) = 'array' AND char_length(ceremonies::text) <= 60000),
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.ancestral_halls ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Active users can view halls" ON public.ancestral_halls;
CREATE POLICY "Active users can view halls"
ON public.ancestral_halls FOR SELECT TO authenticated
USING (public.is_active_user());

DROP POLICY IF EXISTS "Admins can insert halls" ON public.ancestral_halls;
CREATE POLICY "Admins can insert halls"
ON public.ancestral_halls FOR INSERT TO authenticated
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can update halls" ON public.ancestral_halls;
CREATE POLICY "Admins can update halls"
ON public.ancestral_halls FOR UPDATE TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can delete halls" ON public.ancestral_halls;
CREATE POLICY "Admins can delete halls"
ON public.ancestral_halls FOR DELETE TO authenticated
USING (public.is_admin());

-- Incense offered at a hall. `offered_by` is the name the member typed
-- (accounts carry no name); `occasion` is the ceremony or death anniversary of
-- that day, if any.
CREATE TABLE IF NOT EXISTS public.hall_incense_offerings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  hall_id uuid NOT NULL REFERENCES public.ancestral_halls(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  offered_by text NOT NULL CHECK (char_length(offered_by) BETWEEN 1 AND 200),
  occasion text NOT NULL DEFAULT '' CHECK (char_length(occasion) <= 200),
  lit_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS hall_incense_offerings_hall_lit_idx
  ON public.hall_incense_offerings (hall_id, lit_at DESC);

ALTER TABLE public.hall_incense_offerings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Active users can view offerings" ON public.hall_incense_offerings;
CREATE POLICY "Active users can view offerings"
ON public.hall_incense_offerings FOR SELECT TO authenticated
USING (public.is_active_user());

DROP POLICY IF EXISTS "Active users can offer incense" ON public.hall_incense_offerings;
CREATE POLICY "Active users can offer incense"
ON public.hall_incense_offerings FOR INSERT TO authenticated
WITH CHECK (public.is_active_user() AND user_id = auth.uid());

DROP POLICY IF EXISTS "Owners and admins can delete offerings" ON public.hall_incense_offerings;
CREATE POLICY "Owners and admins can delete offerings"
ON public.hall_incense_offerings FOR DELETE TO authenticated
USING (user_id = auth.uid() OR public.is_admin());

-- A prayer is its writer's alone: no policy lets anyone else, admins
-- included, read it through the API.
CREATE TABLE IF NOT EXISTS public.hall_incense_prayers (
  offering_id uuid PRIMARY KEY REFERENCES public.hall_incense_offerings(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  prayer text NOT NULL CHECK (char_length(prayer) BETWEEN 1 AND 500)
);

ALTER TABLE public.hall_incense_prayers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Writers can view own prayers" ON public.hall_incense_prayers;
CREATE POLICY "Writers can view own prayers"
ON public.hall_incense_prayers FOR SELECT TO authenticated
USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Writers can add own prayers" ON public.hall_incense_prayers;
CREATE POLICY "Writers can add own prayers"
ON public.hall_incense_prayers FOR INSERT TO authenticated
WITH CHECK (
  public.is_active_user()
  AND user_id = auth.uid()
  -- only on an offering of one's own
  AND EXISTS (
    SELECT 1 FROM public.hall_incense_offerings o
    WHERE o.id = offering_id AND o.user_id = auth.uid()
  )
);

DROP POLICY IF EXISTS "Writers can delete own prayers" ON public.hall_incense_prayers;
CREATE POLICY "Writers can delete own prayers"
ON public.hall_incense_prayers FOR DELETE TO authenticated
USING (user_id = auth.uid());

-- Photos of the hall.
ALTER TABLE public.gallery_items
  ADD COLUMN IF NOT EXISTS hall_id uuid REFERENCES public.ancestral_halls(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS gallery_items_hall_id_idx
  ON public.gallery_items (hall_id) WHERE hall_id IS NOT NULL;

REVOKE ALL ON public.ancestral_halls FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ancestral_halls TO authenticated;
GRANT ALL ON public.ancestral_halls TO service_role;

REVOKE ALL ON public.hall_incense_offerings FROM anon, authenticated;
GRANT SELECT, INSERT, DELETE ON public.hall_incense_offerings TO authenticated;
GRANT ALL ON public.hall_incense_offerings TO service_role;

REVOKE ALL ON public.hall_incense_prayers FROM anon, authenticated;
GRANT SELECT, INSERT, DELETE ON public.hall_incense_prayers TO authenticated;
GRANT ALL ON public.hall_incense_prayers TO service_role;
