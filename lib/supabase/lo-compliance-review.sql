-- Dett.io: compliance review changes for loan officer pages (Sentinel, Dec 3 2026).
-- Paste into the Supabase SQL editor AFTER sql/6-lo-state-footer.sql. Safe to run more than once.
-- This becomes the LAST file that defines lo_profiles_lock_owner_fields and
-- lo_profile_is_publishable. If you re-paste lo-free-tier.sql (sql/2) later, paste this file again.
--
-- What changes:
-- 1. company_domain: the company website domain. Required to publish. The apply
--    note says "Opens on {company}'s site." only when the link is on it.
-- 2. States are not checked one by one. The only admin gate stays the NMLS ID
--    and name check. The loan officer attests their states and license details
--    are correct and kept current.
-- 3. ny_dfs_lo_confirmed_at: the loan officer confirms their company's New York
--    DFS website authorization covers the page. Needed to publish with New York.
-- 4. Company approval (the attestation) also clears when state license details,
--    the apply link or label, the equal housing logo, office address, phone or
--    company domain change.
-- 5. lo_company_apply_hosts: point-of-sale hosts an admin allowlists for a
--    company (by company NMLS ID). Anyone can read them; only the service role writes.
--
-- After running: live pages without a company domain, or with New York and no
-- DFS confirmation, go private until the loan officer fixes them.

ALTER TABLE lo_profiles ADD COLUMN IF NOT EXISTS company_domain TEXT;
ALTER TABLE lo_profiles ADD COLUMN IF NOT EXISTS ny_dfs_lo_confirmed_at TIMESTAMPTZ;

ALTER TABLE lo_profiles DROP CONSTRAINT IF EXISTS lo_profiles_company_domain_format;
ALTER TABLE lo_profiles
  ADD CONSTRAINT lo_profiles_company_domain_format
  CHECK (company_domain IS NULL OR (char_length(company_domain) <= 120 AND company_domain ~ '^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$'));

ALTER TABLE lo_profiles DROP CONSTRAINT IF EXISTS lo_profiles_preapproval_label_length;
ALTER TABLE lo_profiles DROP CONSTRAINT IF EXISTS lo_profiles_preapproval_label_choice;
-- Old free-text labels become the default ("Start your application").
UPDATE lo_profiles
  SET preapproval_label = NULL
  WHERE preapproval_label IS NOT NULL
    AND preapproval_label NOT IN ('apply_now', 'apply_with_company', 'get_preapproved', 'get_prequalified', 'talk_about_loan', 'start_application');
ALTER TABLE lo_profiles
  ADD CONSTRAINT lo_profiles_preapproval_label_choice
  CHECK (preapproval_label IS NULL OR preapproval_label IN ('start_application', 'apply_now', 'apply_with_company', 'get_preapproved', 'get_prequalified', 'talk_about_loan'));

CREATE TABLE IF NOT EXISTS lo_company_apply_hosts (
  company_nmls_id TEXT NOT NULL CHECK (company_nmls_id ~ '^\d{1,12}$'),
  host TEXT NOT NULL CHECK (char_length(host) <= 120 AND host ~ '^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by TEXT,
  PRIMARY KEY (company_nmls_id, host)
);
ALTER TABLE lo_company_apply_hosts ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone reads apply hosts" ON lo_company_apply_hosts;
CREATE POLICY "Anyone reads apply hosts" ON lo_company_apply_hosts FOR SELECT TO anon, authenticated USING (TRUE);
REVOKE ALL ON TABLE lo_company_apply_hosts FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE lo_company_apply_hosts TO anon, authenticated;
GRANT ALL ON TABLE lo_company_apply_hosts TO service_role;

-- A company domain, and New York only with the loan officer's DFS confirmation.
DROP FUNCTION IF EXISTS lo_profile_review_ready(TEXT[], TEXT[], TEXT, TIMESTAMPTZ);
CREATE OR REPLACE FUNCTION lo_profile_review_ready(
  p_licensed_states TEXT[],
  p_company_domain TEXT,
  p_ny_dfs_lo_confirmed_at TIMESTAMPTZ
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SET search_path = pg_temp
AS $$
  SELECT
    btrim(coalesce(p_company_domain, '')) <> ''
    AND (NOT ('NY' = ANY(coalesce(p_licensed_states, ARRAY[]::text[]))) OR p_ny_dfs_lo_confirmed_at IS NOT NULL);
$$;
REVOKE ALL ON FUNCTION lo_profile_review_ready(TEXT[], TEXT, TIMESTAMPTZ) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION lo_profile_review_ready(TEXT[], TEXT, TIMESTAMPTZ) TO anon, authenticated, service_role;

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
        lo_profile_nmls_verified(p.nmls_manually_verified, p.nmls_verified_id, p.individual_nmls_id),
        p.full_name,
        p.individual_nmls_id,
        p.company_legal_name,
        p.company_nmls_id,
        p.address,
        p.phone,
        p.licensed_states,
        p.state_disclosures
      )
      -- Seeded sample pages (billing_exempt) are fictional.
      AND (p.billing_exempt IS TRUE OR lo_profile_review_ready(p.licensed_states, p.company_domain, p.ny_dfs_lo_confirmed_at))
      AND lo_profile_has_affordability_first(p.id)
      AND lo_profile_plan_ready(p.billing_exempt, p.subscription_status, p.free_plan_chosen, p.free_calculator_slug)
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
      NEW.billing_exempt := FALSE;
      NEW.subscription_status := NULL;
      NEW.hide_powered_by := FALSE;
      NEW.company_attested_at := NULL;
      NEW.company_attestation_text := NULL;
      NEW.nmls_verified_id := NULL;
      NEW.nmls_verified_at := NULL;
      NEW.nmls_check_result := NULL;
      NEW.nmls_checked_at := NULL;
      NEW.free_plan_chosen := FALSE;
    ELSE
      NEW.owner_user_id := OLD.owner_user_id;
      NEW.nmls_manually_verified := OLD.nmls_manually_verified;
      NEW.billing_exempt := OLD.billing_exempt;
      NEW.subscription_status := OLD.subscription_status;
      NEW.hide_powered_by := OLD.hide_powered_by;
      NEW.company_attested_at := OLD.company_attested_at;
      NEW.company_attestation_text := OLD.company_attestation_text;
      NEW.nmls_verified_id := OLD.nmls_verified_id;
      NEW.nmls_verified_at := OLD.nmls_verified_at;
      NEW.nmls_check_result := OLD.nmls_check_result;
      NEW.nmls_checked_at := OLD.nmls_checked_at;
      NEW.free_plan_chosen := OLD.free_plan_chosen;
      -- A new NMLS ID or name needs a new check. The page goes private.
      IF btrim(coalesce(NEW.individual_nmls_id, ''))
           IS DISTINCT FROM btrim(coalesce(OLD.individual_nmls_id, ''))
         OR lower(btrim(coalesce(NEW.full_name, '')))
           IS DISTINCT FROM lower(btrim(coalesce(OLD.full_name, '')))
      THEN
        NEW.nmls_verified_id := NULL;
        NEW.nmls_verified_at := NULL;
        NEW.nmls_check_result := NULL;
        NEW.nmls_checked_at := NULL;
        NEW.nmls_manually_verified := FALSE;
        NEW.published := FALSE;
      END IF;
      IF btrim(coalesce(NEW.company_legal_name, ''))
           IS DISTINCT FROM btrim(coalesce(OLD.company_legal_name, ''))
         OR btrim(coalesce(NEW.company_dba, ''))
           IS DISTINCT FROM btrim(coalesce(OLD.company_dba, ''))
         OR btrim(coalesce(NEW.company_nmls_id, ''))
           IS DISTINCT FROM btrim(coalesce(OLD.company_nmls_id, ''))
         OR (
           SELECT coalesce(array_agg(state_code ORDER BY state_code), ARRAY[]::text[])
           FROM (
             SELECT DISTINCT btrim(raw_code) AS state_code
             FROM unnest(coalesce(NEW.licensed_states, ARRAY[]::text[])) AS licensed(raw_code)
           ) AS next_states
         ) IS DISTINCT FROM (
           SELECT coalesce(array_agg(state_code ORDER BY state_code), ARRAY[]::text[])
           FROM (
             SELECT DISTINCT btrim(raw_code) AS state_code
             FROM unnest(coalesce(OLD.licensed_states, ARRAY[]::text[])) AS licensed(raw_code)
           ) AS previous_states
         )
         OR (
           SELECT coalesce(array_agg(DISTINCT code ORDER BY code), ARRAY[]::text[])
           FROM unnest(coalesce(NEW.temporary_authority_states, ARRAY[]::text[])) AS ta(code)
         ) IS DISTINCT FROM (
           SELECT coalesce(array_agg(DISTINCT code ORDER BY code), ARRAY[]::text[])
           FROM unnest(coalesce(OLD.temporary_authority_states, ARRAY[]::text[])) AS ta(code)
         )
         -- Any other ad change also needs the company to approve again (A.R.S. 6-991.02(N)(2); WAC 208-620-622(5)).
         OR NEW.state_license_info IS DISTINCT FROM OLD.state_license_info
         OR btrim(coalesce(NEW.preapproval_url, '')) IS DISTINCT FROM btrim(coalesce(OLD.preapproval_url, ''))
         OR btrim(coalesce(NEW.preapproval_label, '')) IS DISTINCT FROM btrim(coalesce(OLD.preapproval_label, ''))
         OR NEW.equal_housing_variant IS DISTINCT FROM OLD.equal_housing_variant
         OR btrim(coalesce(NEW.address, '')) IS DISTINCT FROM btrim(coalesce(OLD.address, ''))
         OR btrim(coalesce(NEW.phone, '')) IS DISTINCT FROM btrim(coalesce(OLD.phone, ''))
         OR lower(btrim(coalesce(NEW.company_domain, ''))) IS DISTINCT FROM lower(btrim(coalesce(OLD.company_domain, '')))
      THEN
        NEW.company_attested_at := NULL;
        NEW.company_attestation_text := NULL;
        NEW.published := FALSE;
      END IF;
      -- Free and paid pages both publish. NMLS verification is never skipped.
      IF NEW.published IS TRUE AND OLD.published IS DISTINCT FROM TRUE THEN
        IF NEW.company_attested_at IS NULL
          OR btrim(coalesce(NEW.company_attestation_text, '')) = ''
          OR NOT lo_profile_fields_ready(
            lo_profile_nmls_verified(NEW.nmls_manually_verified, NEW.nmls_verified_id, NEW.individual_nmls_id),
            NEW.full_name,
            NEW.individual_nmls_id,
            NEW.company_legal_name,
            NEW.company_nmls_id,
            NEW.address,
            NEW.phone,
            NEW.licensed_states,
            NEW.state_disclosures
          ) OR NOT lo_profile_review_ready(NEW.licensed_states, NEW.company_domain, NEW.ny_dfs_lo_confirmed_at)
          OR NOT lo_profile_has_affordability_first(NEW.id)
          OR NOT lo_profile_plan_ready(NEW.billing_exempt, NEW.subscription_status, NEW.free_plan_chosen, NEW.free_calculator_slug) THEN
          RAISE EXCEPTION 'This page is not ready to publish'
            USING ERRCODE = '42501';
        END IF;
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS lo_profiles_lock_owner_fields ON lo_profiles;
CREATE TRIGGER lo_profiles_lock_owner_fields
  BEFORE INSERT OR UPDATE ON lo_profiles
  FOR EACH ROW
  EXECUTE FUNCTION lo_profiles_lock_owner_fields();

REVOKE ALL ON FUNCTION lo_profile_is_publishable(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION lo_profile_is_publishable(UUID) TO anon, authenticated, service_role;
REVOKE ALL ON FUNCTION lo_profiles_lock_owner_fields() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION lo_profiles_lock_owner_fields() TO authenticated, service_role;

-- Live pages that no longer meet the rules go private now. Owners publish again
-- once they add a company domain (and the New York confirmation, if they list New York).
UPDATE lo_profiles AS p
  SET published = FALSE
  WHERE p.published IS TRUE
    AND p.billing_exempt IS NOT TRUE
    AND NOT lo_profile_review_ready(p.licensed_states, p.company_domain, p.ny_dfs_lo_confirmed_at);
