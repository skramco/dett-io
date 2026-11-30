-- ENG-607 loan officer Stripe billing.
-- Paste this file into the Supabase SQL editor after lo-publish.sql.
-- Safe to run more than once.
--
-- Adds billing_exempt and subscription_status on lo_profiles, and lo_billing
-- for the Stripe customer, subscription, status, and period. Card numbers are
-- not stored. Seeded casey-rivera and jordan-hale-draft stay exempt so the
-- public sample does not need a Stripe customer. jordan-hale-draft stays
-- hidden because it is still unverified and incomplete.
--
-- A signed-in owner cannot set billing_exempt or subscription_status, and
-- cannot publish unless the subscription is active or the row is exempt.
-- Re-running lib/supabase/lo-publish.sql restores the older publish rule.
-- Paste this file again after that.

ALTER TABLE public.lo_profiles
  ADD COLUMN IF NOT EXISTS billing_exempt BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE public.lo_profiles
  ADD COLUMN IF NOT EXISTS subscription_status TEXT;

UPDATE public.lo_profiles
SET billing_exempt = TRUE
WHERE slug IN ('casey-rivera', 'jordan-hale-draft');

CREATE TABLE IF NOT EXISTS lo_billing (
  profile_id UUID PRIMARY KEY REFERENCES lo_profiles(id) ON DELETE CASCADE,
  owner_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  stripe_customer_id TEXT,
  stripe_subscription_id TEXT,
  status TEXT NOT NULL,
  current_period_start TIMESTAMP WITH TIME ZONE,
  current_period_end TIMESTAMP WITH TIME ZONE,
  cancel_at_period_end BOOLEAN NOT NULL DEFAULT FALSE,
  last_event_created BIGINT NOT NULL DEFAULT 0,
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  CONSTRAINT lo_billing_status_format CHECK (status ~ '^[a-z_]{1,40}$'),
  CONSTRAINT lo_billing_last_event_nonnegative CHECK (last_event_created >= 0)
);

CREATE UNIQUE INDEX IF NOT EXISTS lo_billing_customer_id_key
  ON lo_billing (stripe_customer_id)
  WHERE stripe_customer_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS lo_billing_subscription_id_key
  ON lo_billing (stripe_subscription_id)
  WHERE stripe_subscription_id IS NOT NULL;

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
      AND (
        p.billing_exempt IS TRUE
        OR p.subscription_status = 'active'
      )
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

CREATE OR REPLACE FUNCTION lo_billing_copy_status()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    UPDATE public.lo_profiles
    SET subscription_status = NULL
    WHERE id = OLD.profile_id;
    RETURN OLD;
  END IF;
  UPDATE public.lo_profiles
  SET subscription_status = NEW.status
  WHERE id = NEW.profile_id;
  RETURN NEW;
END;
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
    ELSE
      NEW.owner_user_id := OLD.owner_user_id;
      NEW.nmls_manually_verified := OLD.nmls_manually_verified;
      NEW.billing_exempt := OLD.billing_exempt;
      NEW.subscription_status := OLD.subscription_status;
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

ALTER TABLE lo_billing ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Owners select own lo billing" ON lo_billing;
CREATE POLICY "Owners select own lo billing"
  ON lo_billing
  FOR SELECT
  TO authenticated
  USING (owner_user_id = auth.uid());

REVOKE ALL ON TABLE lo_billing FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE lo_billing TO authenticated;
GRANT ALL ON TABLE lo_billing TO service_role;

REVOKE ALL ON FUNCTION lo_profile_is_publishable(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION lo_profile_is_publishable(UUID) TO anon, authenticated, service_role;
REVOKE ALL ON FUNCTION lo_profiles_lock_owner_fields() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION lo_profiles_lock_owner_fields() TO authenticated, service_role;
REVOKE ALL ON FUNCTION lo_billing_copy_status() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION lo_billing_copy_status() TO service_role;

DROP TRIGGER IF EXISTS lo_profiles_lock_owner_fields ON lo_profiles;
CREATE TRIGGER lo_profiles_lock_owner_fields
  BEFORE INSERT OR UPDATE ON lo_profiles
  FOR EACH ROW
  EXECUTE FUNCTION lo_profiles_lock_owner_fields();

DROP TRIGGER IF EXISTS update_lo_billing_updated_at ON lo_billing;
CREATE TRIGGER update_lo_billing_updated_at
  BEFORE UPDATE ON lo_billing
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS lo_billing_copy_status ON lo_billing;
CREATE TRIGGER lo_billing_copy_status
  AFTER INSERT OR UPDATE OR DELETE ON lo_billing
  FOR EACH ROW
  EXECUTE FUNCTION lo_billing_copy_status();
