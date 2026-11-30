-- ENG-605 loan officer sign-in, claim, and draft saves.
-- Paste this file into the Supabase SQL editor after schema.sql (or on a
-- database that already has lo_profiles). Safe to run more than once.
-- It does not change lo_profile_is_publishable and does not edit seed rows.
-- The published column and its backfill live in lib/supabase/lo-publish.sql.
-- Run that file first on a database that does not have lo_profiles.published yet.
-- Re-running this file keeps the publish lock and the calculator delete grant.
--
-- The email code itself stays in Supabase Auth. lo_auth_email_sends stores
-- send times and failed-attempt counts only.

-- One auth user owns at most one profile. Unclaimed rows (NULL) may repeat.
DROP INDEX IF EXISTS lo_profiles_owner_user_id_idx;
CREATE UNIQUE INDEX IF NOT EXISTS lo_profiles_owner_user_id_key ON lo_profiles (owner_user_id);

-- anon reads publishable rows only. Recreate the old policy so authenticated
-- is no longer on it.
DROP POLICY IF EXISTS "Allow anon read publishable lo profiles" ON lo_profiles;
CREATE POLICY "Allow anon read publishable lo profiles"
  ON lo_profiles
  FOR SELECT
  TO anon
  USING (lo_profile_is_publishable(id));

DROP POLICY IF EXISTS "Allow anon read publishable lo profile calculators" ON lo_profile_calculators;
CREATE POLICY "Allow anon read publishable lo profile calculators"
  ON lo_profile_calculators
  FOR SELECT
  TO anon
  USING (lo_profile_is_publishable(profile_id));

CREATE OR REPLACE FUNCTION lo_profile_owned_by_current_user(target_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.lo_profiles
    WHERE id = target_id
      AND owner_user_id = auth.uid()
  );
$$;

DROP POLICY IF EXISTS "Owners select own lo profiles" ON lo_profiles;
CREATE POLICY "Owners select own lo profiles"
  ON lo_profiles
  FOR SELECT
  TO authenticated
  USING (owner_user_id = auth.uid());

DROP POLICY IF EXISTS "Owners insert own lo profiles" ON lo_profiles;
CREATE POLICY "Owners insert own lo profiles"
  ON lo_profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (owner_user_id = auth.uid());

DROP POLICY IF EXISTS "Owners update own lo profiles" ON lo_profiles;
CREATE POLICY "Owners update own lo profiles"
  ON lo_profiles
  FOR UPDATE
  TO authenticated
  USING (owner_user_id = auth.uid())
  WITH CHECK (owner_user_id = auth.uid());

DROP POLICY IF EXISTS "Owners select own lo profile calculators" ON lo_profile_calculators;
CREATE POLICY "Owners select own lo profile calculators"
  ON lo_profile_calculators
  FOR SELECT
  TO authenticated
  USING (lo_profile_owned_by_current_user(profile_id));

DROP POLICY IF EXISTS "Owners insert own lo profile calculators" ON lo_profile_calculators;
CREATE POLICY "Owners insert own lo profile calculators"
  ON lo_profile_calculators
  FOR INSERT
  TO authenticated
  WITH CHECK (lo_profile_owned_by_current_user(profile_id));

DROP POLICY IF EXISTS "Owners update own lo profile calculators" ON lo_profile_calculators;
CREATE POLICY "Owners update own lo profile calculators"
  ON lo_profile_calculators
  FOR UPDATE
  TO authenticated
  USING (lo_profile_owned_by_current_user(profile_id))
  WITH CHECK (lo_profile_owned_by_current_user(profile_id));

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

REVOKE ALL ON TABLE lo_profiles FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE lo_profiles TO anon;
GRANT SELECT, INSERT, UPDATE ON TABLE lo_profiles TO authenticated;
REVOKE ALL ON TABLE lo_profile_calculators FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE lo_profile_calculators TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE lo_profile_calculators TO authenticated;
GRANT ALL ON TABLE lo_profiles TO service_role;
GRANT ALL ON TABLE lo_profile_calculators TO service_role;

REVOKE ALL ON FUNCTION lo_profile_is_publishable(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION lo_profile_is_publishable(UUID) TO anon, authenticated, service_role;
REVOKE ALL ON FUNCTION lo_profile_owned_by_current_user(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION lo_profile_owned_by_current_user(UUID) TO authenticated, service_role;
REVOKE ALL ON FUNCTION lo_profiles_lock_owner_fields() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION lo_profiles_lock_owner_fields() TO authenticated, service_role;

DROP TRIGGER IF EXISTS lo_profiles_lock_owner_fields ON lo_profiles;
CREATE TRIGGER lo_profiles_lock_owner_fields
  BEFORE INSERT OR UPDATE ON lo_profiles
  FOR EACH ROW
  EXECUTE FUNCTION lo_profiles_lock_owner_fields();

CREATE TABLE IF NOT EXISTS lo_auth_email_sends (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email TEXT NOT NULL,
  sent_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  failed_attempts INTEGER NOT NULL DEFAULT 0,
  invalidated_at TIMESTAMP WITH TIME ZONE,
  CONSTRAINT lo_auth_email_sends_email_lowercase CHECK (email = lower(email) AND position('@' IN email) > 1),
  CONSTRAINT lo_auth_email_sends_failed_attempts_nonnegative CHECK (failed_attempts >= 0)
);

CREATE INDEX IF NOT EXISTS lo_auth_email_sends_email_sent_at_idx
  ON lo_auth_email_sends (email, sent_at DESC);

ALTER TABLE lo_auth_email_sends ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE lo_auth_email_sends FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE lo_auth_email_sends TO service_role;
