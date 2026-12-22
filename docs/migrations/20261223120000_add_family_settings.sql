-- One row of settings the administrator edits for the whole family:
--   * introduction: text about the family (its own page and the family book),
--   * kinship_terms: { "default term": "the family's own term" }.
--
-- Additive only: one new table. No existing table or row changes, and an app
-- that does not know the table keeps working. Safe to run more than once.
-- Active members read, admins update; nobody inserts or deletes the row.

CREATE TABLE IF NOT EXISTS public.family_settings (
  id smallint PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  introduction text NOT NULL DEFAULT '' CHECK (char_length(introduction) <= 20000),
  kinship_terms jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(kinship_terms) = 'object')
);

INSERT INTO public.family_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.family_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Active users can view family settings" ON public.family_settings;
CREATE POLICY "Active users can view family settings"
ON public.family_settings FOR SELECT TO authenticated
USING (public.is_active_user());

DROP POLICY IF EXISTS "Admins can update family settings" ON public.family_settings;
CREATE POLICY "Admins can update family settings"
ON public.family_settings FOR UPDATE TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

REVOKE ALL ON public.family_settings FROM anon, authenticated;
GRANT SELECT, UPDATE ON public.family_settings TO authenticated;
GRANT ALL ON public.family_settings TO service_role;
