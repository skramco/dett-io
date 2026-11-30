-- ENG-615 company-approval attestation.
-- Paste this file into the Supabase SQL editor. Safe to run more than once.
--
-- Adds company_attested_at and company_attestation_text on lo_profiles.
-- The publish route sets them with the service role. A signed-in owner
-- cannot write either column. Changing the company legal name, DBA, company
-- NMLS, or licensed states clears both and unpublishes the row.
-- hide_powered_by is added here only when it is missing, so the shared
-- owner lock can keep it.
--
-- lo_profiles_lock_owner_fields in this file matches
-- lib/supabase/lo-billing.sql, including hide_powered_by.
-- Running this file or lo-billing.sql last is safe.
-- Re-running lib/supabase/lo-publish.sql restores an older owner lock.
-- Paste this file or lo-billing.sql again after that.

ALTER TABLE public.lo_profiles
  ADD COLUMN IF NOT EXISTS company_attested_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE public.lo_profiles
  ADD COLUMN IF NOT EXISTS company_attestation_text TEXT;
ALTER TABLE public.lo_profiles
  ADD COLUMN IF NOT EXISTS hide_powered_by BOOLEAN NOT NULL DEFAULT FALSE;

-- Manual NMLS verification stays an admin flag. Signed-in owners cannot set it.
-- They also cannot set billing_exempt, subscription_status, hide_powered_by,
-- company_attested_at, or company_attestation_text.
-- Changing the company legal name, DBA, company NMLS, or licensed states
-- clears the attestation and unpublishes the row.
-- They can set published only when the row is ready, the subscription is
-- active (or the row is a billing-exempt sample), and an attestation is
-- already stored. New drafts start unpublished and unattested.
-- service_role and the SQL editor (no authenticated JWT) can still set these.
-- Automated NMLS checks are step 2.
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
    ELSE
      NEW.owner_user_id := OLD.owner_user_id;
      NEW.nmls_manually_verified := OLD.nmls_manually_verified;
      NEW.billing_exempt := OLD.billing_exempt;
      NEW.subscription_status := OLD.subscription_status;
      NEW.hide_powered_by := OLD.hide_powered_by;
      NEW.company_attested_at := OLD.company_attested_at;
      NEW.company_attestation_text := OLD.company_attestation_text;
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
      THEN
        NEW.company_attested_at := NULL;
        NEW.company_attestation_text := NULL;
        NEW.published := FALSE;
      END IF;
      IF NEW.published IS TRUE AND OLD.published IS DISTINCT FROM TRUE THEN
        IF NEW.company_attested_at IS NULL
          OR btrim(coalesce(NEW.company_attestation_text, '')) = ''
          OR NOT lo_profile_fields_ready(
            NEW.nmls_manually_verified,
            NEW.full_name,
            NEW.individual_nmls_id,
            NEW.company_legal_name,
            NEW.company_nmls_id,
            NEW.address,
            NEW.phone,
            NEW.licensed_states,
            NEW.state_disclosures
          ) OR NOT lo_profile_has_affordability_first(NEW.id)
          OR NOT (
            NEW.billing_exempt IS TRUE
            OR NEW.subscription_status = 'active'
          ) THEN
          RAISE EXCEPTION 'This page is not ready to publish'
            USING ERRCODE = '42501';
        END IF;
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION lo_profiles_lock_owner_fields() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION lo_profiles_lock_owner_fields() TO authenticated, service_role;

DROP TRIGGER IF EXISTS lo_profiles_lock_owner_fields ON lo_profiles;
CREATE TRIGGER lo_profiles_lock_owner_fields
  BEFORE INSERT OR UPDATE ON lo_profiles
  FOR EACH ROW
  EXECUTE FUNCTION lo_profiles_lock_owner_fields();
