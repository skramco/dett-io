-- ENG-607 loan officer Stripe billing, extended by ENG-612 v2 pricing.
-- Paste this file into the Supabase SQL editor after lo-publish.sql.
-- Safe to run more than once.
--
-- Adds billing_exempt, subscription_status, and hide_powered_by on
-- lo_profiles, and lo_billing for the Stripe customer, subscription, status,
-- and period. ENG-612 adds the plan columns, the credit ledger, and property
-- pages. company_attested_at and company_attestation_text are added here
-- only when they are missing.
-- Card numbers are not stored. Credits stay on the account if the
-- subscription is canceled and are not refunded. Seeded casey-rivera and
-- jordan-hale-draft stay exempt so the public sample does not need a Stripe
-- customer. jordan-hale-draft stays hidden because it is still unverified
-- and incomplete.
--
-- lo_profiles_lock_owner_fields in this file matches
-- lib/supabase/lo-attestation.sql. Owners cannot set billing_exempt,
-- subscription_status, hide_powered_by, company_attested_at, or
-- company_attestation_text. Changing the company legal name, DBA, company
-- NMLS, or licensed states clears the attestation and unpublishes the row.
-- Publish still needs a stored attestation, and an active subscription
-- unless the row is billing-exempt.
-- Running this file or lo-attestation.sql last is safe.
-- Re-running lib/supabase/lo-publish.sql restores an older owner lock.
-- Paste this file again after that.

ALTER TABLE public.lo_profiles
  ADD COLUMN IF NOT EXISTS billing_exempt BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE public.lo_profiles
  ADD COLUMN IF NOT EXISTS subscription_status TEXT;
ALTER TABLE public.lo_profiles
  ADD COLUMN IF NOT EXISTS hide_powered_by BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE public.lo_profiles
  ADD COLUMN IF NOT EXISTS company_attested_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE public.lo_profiles
  ADD COLUMN IF NOT EXISTS company_attestation_text TEXT;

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

ALTER TABLE public.lo_billing ADD COLUMN IF NOT EXISTS billing_period TEXT NOT NULL DEFAULT 'monthly';
ALTER TABLE public.lo_billing ADD COLUMN IF NOT EXISTS calculator_addon TEXT NOT NULL DEFAULT 'none';
ALTER TABLE public.lo_billing ADD COLUMN IF NOT EXISTS extra_calculator_qty INTEGER NOT NULL DEFAULT 0;
ALTER TABLE public.lo_billing ADD COLUMN IF NOT EXISTS remove_branding BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE public.lo_billing ADD COLUMN IF NOT EXISTS auto_top_up BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE public.lo_billing ADD COLUMN IF NOT EXISTS stripe_payment_method_id TEXT;
ALTER TABLE public.lo_billing ADD COLUMN IF NOT EXISTS top_up_failed BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE public.lo_billing ADD COLUMN IF NOT EXISTS top_up_started_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE public.lo_billing ADD COLUMN IF NOT EXISTS pending_top_up_intent TEXT;

ALTER TABLE public.lo_billing DROP CONSTRAINT IF EXISTS lo_billing_period_check;
ALTER TABLE public.lo_billing
  ADD CONSTRAINT lo_billing_period_check CHECK (billing_period IN ('monthly', 'annual'));
ALTER TABLE public.lo_billing DROP CONSTRAINT IF EXISTS lo_billing_addon_check;
ALTER TABLE public.lo_billing
  ADD CONSTRAINT lo_billing_addon_check CHECK (calculator_addon IN ('none', 'each', 'all'));
ALTER TABLE public.lo_billing DROP CONSTRAINT IF EXISTS lo_billing_extra_qty_check;
ALTER TABLE public.lo_billing
  ADD CONSTRAINT lo_billing_extra_qty_check CHECK (extra_calculator_qty >= 0 AND extra_calculator_qty <= 12);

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
    SET subscription_status = NULL,
        hide_powered_by = FALSE
    WHERE id = OLD.profile_id;
    RETURN OLD;
  END IF;
  UPDATE public.lo_profiles
  SET subscription_status = NEW.status,
      hide_powered_by = (NEW.status = 'active' AND NEW.remove_branding IS TRUE)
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

-- ENG-612 property-page credits.
-- Positive rows add cents. The property-page (flyer) row debits 200 cents.
-- Rows are kept when a subscription is canceled. They are not refunded.
-- Card numbers are not stored. stripe_ref is a Checkout Session id or
-- PaymentIntent id and blocks a second grant for the same Stripe object.
CREATE TABLE IF NOT EXISTS lo_property_pages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  profile_id UUID NOT NULL REFERENCES lo_profiles(id) ON DELETE CASCADE,
  published_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  flyer JSONB,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  CONSTRAINT lo_property_pages_lifetime CHECK (expires_at > published_at),
  CONSTRAINT lo_property_pages_flyer_object CHECK (flyer IS NULL OR jsonb_typeof(flyer) = 'object')
);

CREATE INDEX IF NOT EXISTS lo_property_pages_profile_idx
  ON lo_property_pages (profile_id, expires_at);

CREATE TABLE IF NOT EXISTS lo_credit_ledger (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  profile_id UUID NOT NULL REFERENCES lo_profiles(id) ON DELETE CASCADE,
  amount_cents INTEGER NOT NULL,
  reason TEXT NOT NULL,
  stripe_ref TEXT,
  property_page_id UUID REFERENCES lo_property_pages(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  CONSTRAINT lo_credit_ledger_amount_nonzero CHECK (amount_cents <> 0),
  CONSTRAINT lo_credit_ledger_reason CHECK (reason IN ('opening_pack', 'top_up', 'property_page'))
);

CREATE UNIQUE INDEX IF NOT EXISTS lo_credit_ledger_stripe_ref_key
  ON lo_credit_ledger (stripe_ref)
  WHERE stripe_ref IS NOT NULL;

CREATE INDEX IF NOT EXISTS lo_credit_ledger_profile_idx
  ON lo_credit_ledger (profile_id);

-- Serializes a property-page debit for one officer. Refuses when the
-- balance cannot cover 200 cents. Does not charge a card.
CREATE OR REPLACE FUNCTION lo_debit_property_page(target_id UUID, flyer_data JSONB DEFAULT NULL)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  bal INTEGER;
  page_id UUID;
BEGIN
  PERFORM 1 FROM public.lo_profiles WHERE id = target_id FOR UPDATE;
  SELECT COALESCE(SUM(amount_cents), 0) INTO bal
  FROM public.lo_credit_ledger
  WHERE profile_id = target_id;
  IF bal < 200 THEN
    RAISE EXCEPTION 'insufficient credits' USING ERRCODE = 'P0001';
  END IF;
  page_id := uuid_generate_v4();
  INSERT INTO public.lo_property_pages (id, profile_id, published_at, expires_at, flyer)
  VALUES (page_id, target_id, NOW(), NOW() + INTERVAL '45 days', flyer_data);
  INSERT INTO public.lo_credit_ledger (profile_id, amount_cents, reason, property_page_id)
  VALUES (target_id, -200, 'property_page', page_id);
  RETURN page_id;
END;
$$;

-- One off-session top-up at a time. A lock older than 2 minutes can be taken.
CREATE OR REPLACE FUNCTION lo_claim_top_up(target_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  claimed UUID;
BEGIN
  UPDATE public.lo_billing
  SET top_up_started_at = NOW()
  WHERE profile_id = target_id
    AND (
      top_up_started_at IS NULL
      OR top_up_started_at < NOW() - INTERVAL '2 minutes'
    )
  RETURNING profile_id INTO claimed;
  RETURN claimed IS NOT NULL;
END;
$$;

CREATE OR REPLACE FUNCTION lo_release_top_up(target_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  UPDATE public.lo_billing
  SET top_up_started_at = NULL
  WHERE profile_id = target_id;
END;
$$;

ALTER TABLE lo_property_pages ENABLE ROW LEVEL SECURITY;
ALTER TABLE lo_credit_ledger ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Owners select own property pages" ON lo_property_pages;
CREATE POLICY "Owners select own property pages"
  ON lo_property_pages
  FOR SELECT
  TO authenticated
  USING (lo_profile_owned_by_current_user(profile_id));

DROP POLICY IF EXISTS "Owners select own credit ledger" ON lo_credit_ledger;
CREATE POLICY "Owners select own credit ledger"
  ON lo_credit_ledger
  FOR SELECT
  TO authenticated
  USING (lo_profile_owned_by_current_user(profile_id));

REVOKE ALL ON TABLE lo_property_pages FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE lo_property_pages TO authenticated;
GRANT ALL ON TABLE lo_property_pages TO service_role;

REVOKE ALL ON TABLE lo_credit_ledger FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE lo_credit_ledger TO authenticated;
GRANT ALL ON TABLE lo_credit_ledger TO service_role;

REVOKE ALL ON FUNCTION lo_debit_property_page(UUID, JSONB) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION lo_debit_property_page(UUID, JSONB) TO service_role;
REVOKE ALL ON FUNCTION lo_claim_top_up(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION lo_claim_top_up(UUID) TO service_role;
REVOKE ALL ON FUNCTION lo_release_top_up(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION lo_release_top_up(UUID) TO service_role;
