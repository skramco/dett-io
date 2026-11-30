-- ENG-606 loan officer editor: published flag and verify-then-publish.
-- Paste this file into the Supabase SQL editor on a database that already
-- has lo_profiles. Safe to run more than once.
--
-- ENG-607 billing is a later paste: lib/supabase/lo-billing.sql.
-- Re-running this file restores the publish rule from before billing.
-- Paste lo-billing.sql again after that so a public page needs an active
-- subscription, except seeded sample rows.
--
-- The first run adds published (default false) and marks rows that were
-- already public as published, including seeded casey-rivera. Later runs do
-- not publish a page the owner has unpublished.
-- jordan-hale-draft stays hidden: it is unverified and incomplete.
--
-- Owners still cannot set nmls_manually_verified. After you review NMLS
-- Consumer Access, uncomment the UPDATE at the bottom, set the slug, and run
-- that statement on its own.

CREATE OR REPLACE FUNCTION lo_profile_fields_ready(
  p_nmls_manually_verified BOOLEAN,
  p_full_name TEXT,
  p_individual_nmls_id TEXT,
  p_company_legal_name TEXT,
  p_company_nmls_id TEXT,
  p_address TEXT,
  p_phone TEXT,
  p_licensed_states TEXT[],
  p_state_disclosures JSONB
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SET search_path = pg_temp
AS $$
  SELECT
    p_nmls_manually_verified IS TRUE
    AND btrim(coalesce(p_full_name, '')) <> ''
    AND btrim(coalesce(p_individual_nmls_id, '')) <> ''
    AND btrim(coalesce(p_company_legal_name, '')) <> ''
    AND btrim(coalesce(p_company_nmls_id, '')) <> ''
    AND btrim(coalesce(p_address, '')) <> ''
    AND btrim(coalesce(p_phone, '')) <> ''
    AND cardinality(coalesce(p_licensed_states, '{}')) > 0
    AND cardinality(p_licensed_states) = (
      SELECT count(DISTINCT state_code)
      FROM unnest(p_licensed_states) AS licensed(state_code)
    )
    AND NOT EXISTS (
      SELECT 1
      FROM unnest(p_licensed_states) AS licensed(state_code)
      WHERE licensed.state_code !~ '^[A-Z]{2}$'
        OR jsonb_typeof(coalesce(p_state_disclosures, '{}'::jsonb) -> licensed.state_code) IS DISTINCT FROM 'string'
        OR btrim(coalesce(p_state_disclosures ->> licensed.state_code, '')) = ''
    );
$$;

CREATE OR REPLACE FUNCTION lo_profile_has_affordability_first(target_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.lo_profile_calculators AS c
    WHERE c.profile_id = target_id
      AND c.calculator_slug = 'affordability'
      AND c.sort_order = 0
  );
$$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'lo_profiles'
      AND column_name = 'published'
  ) THEN
    ALTER TABLE public.lo_profiles
      ADD COLUMN published BOOLEAN NOT NULL DEFAULT FALSE;
    UPDATE public.lo_profiles AS p
    SET published = TRUE
    WHERE lo_profile_fields_ready(
      p.nmls_manually_verified,
      p.full_name,
      p.individual_nmls_id,
      p.company_legal_name,
      p.company_nmls_id,
      p.address,
      p.phone,
      p.licensed_states,
      p.state_disclosures
    )
    AND lo_profile_has_affordability_first(p.id);
  END IF;
END $$;

CREATE OR REPLACE FUNCTION lo_profile_is_publishable(target_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.lo_profiles AS p
    WHERE p.id = target_id
      AND p.published IS TRUE
      AND lo_profile_fields_ready(
        p.nmls_manually_verified,
        p.full_name,
        p.individual_nmls_id,
        p.company_legal_name,
        p.company_nmls_id,
        p.address,
        p.phone,
        p.licensed_states,
        p.state_disclosures
      )
      AND lo_profile_has_affordability_first(p.id)
  );
$$;

CREATE OR REPLACE FUNCTION lo_profiles_lock_owner_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF auth.role() = 'authenticated' THEN
    IF TG_OP = 'INSERT' THEN
      NEW.owner_user_id := auth.uid();
      NEW.nmls_manually_verified := FALSE;
      NEW.published := FALSE;
    ELSE
      NEW.owner_user_id := OLD.owner_user_id;
      NEW.nmls_manually_verified := OLD.nmls_manually_verified;
      IF NEW.published IS TRUE AND OLD.published IS DISTINCT FROM TRUE THEN
        IF NOT lo_profile_fields_ready(
          NEW.nmls_manually_verified,
          NEW.full_name,
          NEW.individual_nmls_id,
          NEW.company_legal_name,
          NEW.company_nmls_id,
          NEW.address,
          NEW.phone,
          NEW.licensed_states,
          NEW.state_disclosures
        ) OR NOT lo_profile_has_affordability_first(NEW.id) THEN
          RAISE EXCEPTION 'This page is not ready to publish'
            USING ERRCODE = '42501';
        END IF;
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP POLICY IF EXISTS "Owners delete own lo profile calculators" ON lo_profile_calculators;
CREATE POLICY "Owners delete own lo profile calculators"
  ON lo_profile_calculators
  FOR DELETE
  TO authenticated
  USING (lo_profile_owned_by_current_user(profile_id));

CREATE OR REPLACE FUNCTION lo_profile_calculators_keep_affordability()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF OLD.calculator_slug = 'affordability' AND auth.role() = 'authenticated' THEN
    RAISE EXCEPTION 'Affordability stays on the page'
      USING ERRCODE = '42501';
  END IF;
  RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS lo_profiles_lock_owner_fields ON lo_profiles;
CREATE TRIGGER lo_profiles_lock_owner_fields
  BEFORE INSERT OR UPDATE ON lo_profiles
  FOR EACH ROW
  EXECUTE FUNCTION lo_profiles_lock_owner_fields();

DROP TRIGGER IF EXISTS lo_profile_calculators_keep_affordability ON lo_profile_calculators;
CREATE TRIGGER lo_profile_calculators_keep_affordability
  BEFORE DELETE ON lo_profile_calculators
  FOR EACH ROW
  EXECUTE FUNCTION lo_profile_calculators_keep_affordability();

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE lo_profile_calculators TO authenticated;

REVOKE ALL ON FUNCTION lo_profile_fields_ready(BOOLEAN, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT[], JSONB) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION lo_profile_fields_ready(BOOLEAN, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT[], JSONB) TO anon, authenticated, service_role;
REVOKE ALL ON FUNCTION lo_profile_has_affordability_first(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION lo_profile_has_affordability_first(UUID) TO anon, authenticated, service_role;
REVOKE ALL ON FUNCTION lo_profile_is_publishable(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION lo_profile_is_publishable(UUID) TO anon, authenticated, service_role;
REVOKE ALL ON FUNCTION lo_profiles_lock_owner_fields() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION lo_profiles_lock_owner_fields() TO authenticated, service_role;
REVOKE ALL ON FUNCTION lo_profile_calculators_keep_affordability() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION lo_profile_calculators_keep_affordability() TO authenticated, service_role;

-- Manual NMLS verification. Uncomment, replace the slug, and run this statement
-- on its own. The owner cannot set this flag. Publishing is a separate editor step.
-- UPDATE lo_profiles
-- SET nmls_manually_verified = TRUE
-- WHERE slug = 'REPLACE_WITH_SLUG';
