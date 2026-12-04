-- Dett.io: compliance review changes for loan officer pages (Sentinel, Dec 3 2026).
-- Paste into the Supabase SQL editor AFTER sql/6-lo-state-footer.sql. Safe to run more than once.
-- This becomes the LAST file that defines lo_profiles_lock_owner_fields and
-- lo_profile_is_publishable. If you re-paste lo-free-tier.sql (sql/2) later, paste this file again.
--
-- What changes:
-- 1. company_domain: the company website domain. Required to publish. The apply
--    note says "Opens on {company}'s site." only when the link is on it.
-- 2. nmls_verified_states / nmls_states_checked_at: an admin ticks each state on
--    NMLS Consumer Access. Every selected state must be verified to publish.
--    Owners cannot write these. Removing a state drops its check; changing the
--    company name, DBA or company NMLS ID clears every check. There is no
--    monthly re-check: the loan officer attests they will keep it current.
-- 3. ny_dfs_lo_confirmed_at (owner) / ny_dfs_website_confirmed_at (admin):
--    New York cannot be added until an admin accepts the DFS confirmation.
-- 4. Company approval (the attestation) also clears when state license details,
--    the apply link or label, the equal housing logo, office address, phone or
--    company domain change.
-- 5. lo_company_apply_hosts: point-of-sale hosts an admin allowlists for a
--    company (by company NMLS ID). Anyone can read them; only the service role writes.
--
-- After running: pages that were live go private until an admin checks their
-- states on /admin and the loan officer adds a company domain and confirms
-- company approval again (the approval sentence changed).

ALTER TABLE lo_profiles ADD COLUMN IF NOT EXISTS company_domain TEXT;
ALTER TABLE lo_profiles ADD COLUMN IF NOT EXISTS nmls_verified_states TEXT[] NOT NULL DEFAULT ARRAY[]::text[];
ALTER TABLE lo_profiles ADD COLUMN IF NOT EXISTS nmls_states_checked_at TIMESTAMPTZ;
ALTER TABLE lo_profiles ADD COLUMN IF NOT EXISTS ny_dfs_lo_confirmed_at TIMESTAMPTZ;
ALTER TABLE lo_profiles ADD COLUMN IF NOT EXISTS ny_dfs_website_confirmed_at TIMESTAMPTZ;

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

-- Every selected state verified by an admin, a company domain, and New York
-- only with an admin-accepted DFS confirmation.
CREATE OR REPLACE FUNCTION lo_profile_review_ready(
  p_licensed_states TEXT[],
  p_verified_states TEXT[],
  p_company_domain TEXT,
  p_ny_dfs_website_confirmed_at TIMESTAMPTZ
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SET search_path = pg_temp
AS $$
  SELECT
    btrim(coalesce(p_company_domain, '')) <> ''
    AND coalesce(p_licensed_states, ARRAY[]::text[]) <@ coalesce(p_verified_states, ARRAY[]::text[])
    AND (NOT ('NY' = ANY(coalesce(p_licensed_states, ARRAY[]::text[]))) OR p_ny_dfs_website_confirmed_at IS NOT NULL);
$$;
REVOKE ALL ON FUNCTION lo_profile_review_ready(TEXT[], TEXT[], TEXT, TIMESTAMPTZ) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION lo_profile_review_ready(TEXT[], TEXT[], TEXT, TIMESTAMPTZ) TO anon, authenticated, service_role;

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
      -- Seeded sample pages (billing_exempt) are fictional and have no NMLS record to check.
      AND (p.billing_exempt IS TRUE OR lo_profile_review_ready(p.licensed_states, p.nmls_verified_states, p.company_domain, p.ny_dfs_website_confirmed_at))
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
      NEW.nmls_verified_states := ARRAY[]::text[];
      NEW.nmls_states_checked_at := NULL;
      NEW.ny_dfs_website_confirmed_at := NULL;
      IF 'NY' = ANY(coalesce(NEW.licensed_states, ARRAY[]::text[])) THEN
        RAISE EXCEPTION 'New York requires DFS approval of this website first'
          USING ERRCODE = '42501';
      END IF;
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
      NEW.nmls_verified_states := OLD.nmls_verified_states;
      NEW.nmls_states_checked_at := OLD.nmls_states_checked_at;
      NEW.ny_dfs_website_confirmed_at := OLD.ny_dfs_website_confirmed_at;
      -- New York can be added only after an admin accepts the DFS website confirmation.
      IF 'NY' = ANY(coalesce(NEW.licensed_states, ARRAY[]::text[]))
         AND NOT ('NY' = ANY(coalesce(OLD.licensed_states, ARRAY[]::text[])))
         AND NEW.ny_dfs_website_confirmed_at IS NULL
      THEN
        RAISE EXCEPTION 'New York requires DFS approval of this website first'
          USING ERRCODE = '42501';
      END IF;
      -- A changed state list keeps verification only for states still selected.
      NEW.nmls_verified_states := ARRAY(
        SELECT v FROM unnest(coalesce(NEW.nmls_verified_states, ARRAY[]::text[])) AS verified(v)
        WHERE v = ANY(coalesce(NEW.licensed_states, ARRAY[]::text[]))
      );
      -- Company identity changes clear every state check.
      IF btrim(coalesce(NEW.company_legal_name, '')) IS DISTINCT FROM btrim(coalesce(OLD.company_legal_name, ''))
         OR btrim(coalesce(NEW.company_dba, '')) IS DISTINCT FROM btrim(coalesce(OLD.company_dba, ''))
         OR btrim(coalesce(NEW.company_nmls_id, '')) IS DISTINCT FROM btrim(coalesce(OLD.company_nmls_id, ''))
      THEN
        NEW.nmls_verified_states := ARRAY[]::text[];
        NEW.nmls_states_checked_at := NULL;
      END IF;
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
        NEW.nmls_verified_states := ARRAY[]::text[];
        NEW.nmls_states_checked_at := NULL;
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
          ) OR NOT lo_profile_review_ready(NEW.licensed_states, NEW.nmls_verified_states, NEW.company_domain, NEW.ny_dfs_website_confirmed_at)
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
-- once an admin has checked their states and they confirm company approval.
UPDATE lo_profiles AS p
  SET published = FALSE
  WHERE p.published IS TRUE
    AND p.billing_exempt IS NOT TRUE
    AND NOT lo_profile_review_ready(p.licensed_states, p.nmls_verified_states, p.company_domain, p.ny_dfs_website_confirmed_at);
