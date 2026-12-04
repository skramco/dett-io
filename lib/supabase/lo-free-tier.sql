-- ENG-676 free LO plan, $2 property flyers keyed by NMLS ID, and the
-- one-time automated NMLS check.
-- Paste this file into the Supabase SQL editor after lo-billing.sql,
-- lo-attestation.sql and lo-flyers.sql. Safe to run more than once.
-- It must be the LAST file that defines lo_profiles_lock_owner_fields and
-- lo_profile_is_publishable. If you re-paste lo-publish.sql, lo-owner-auth.sql,
-- lo-attestation.sql or lo-billing.sql later, paste this file again.
--
-- What changes:
-- 1. Free plan. A page no longer needs an active subscription to publish.
--    It still needs NMLS verification, every checklist field, Affordability
--    stored first, and the company attestation. A lapsed subscription now
--    falls back to the free plan instead of hiding the page. The free page
--    shows one calculator, free_calculator_slug, chosen by the LO. The saved
--    paid picks stay stored for when the LO subscribes again.
-- 2. NMLS check. The app runs one lookup against a licensed NMLS feed at
--    sign-up and writes nmls_verified_id, nmls_verified_at, nmls_check_result
--    and nmls_checked_at with the service role. Owners cannot write them.
--    Changing the individual NMLS ID or the name clears the verification and
--    unpublishes the page. One verified NMLS ID backs at most one profile.
--    nmls_manually_verified stays as the support override.
--    lo_nmls_checks keeps one row per lookup: the NMLS ID, the submitted name,
--    the matched name, the result and the date. Nothing else is stored.
-- 3. Flyers. lo_flyer_usage records every flyer against the verified NMLS ID.
--    The first 2 per NMLS ID are free, for the life of that ID, whatever the
--    account or email. Then each flyer is a $2 card charge. Legacy credit
--    from the old $20 pack is spent first. Rows survive profile deletion.
--    lo_publish_flyer() enforces this under a lock on the NMLS ID.
-- 4. Credits. The auto top-up functions are dropped. lo_credit_ledger stays
--    read-only history; any positive balance is spent on flyers before a card
--    charge. auto_top_up, top_up_* and pending_top_up_intent columns are left
--    in place and no longer used.
--
-- Support override (verifies without a lookup). Run on its own, set both values:
-- UPDATE lo_profiles
-- SET nmls_manually_verified = TRUE,
--     nmls_verified_id = btrim(individual_nmls_id),
--     nmls_verified_at = NOW(),
--     nmls_check_result = 'verified',
--     nmls_checked_at = NOW()
-- WHERE slug = 'REPLACE_WITH_SLUG';

ALTER TABLE public.lo_profiles
  ADD COLUMN IF NOT EXISTS free_calculator_slug TEXT NOT NULL DEFAULT 'affordability';
ALTER TABLE public.lo_profiles
  ADD COLUMN IF NOT EXISTS nmls_verified_id TEXT;
ALTER TABLE public.lo_profiles
  ADD COLUMN IF NOT EXISTS nmls_verified_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE public.lo_profiles
  ADD COLUMN IF NOT EXISTS nmls_check_result TEXT;
ALTER TABLE public.lo_profiles
  ADD COLUMN IF NOT EXISTS nmls_checked_at TIMESTAMP WITH TIME ZONE;

ALTER TABLE public.lo_profiles DROP CONSTRAINT IF EXISTS lo_profiles_free_calculator_slug_format;
ALTER TABLE public.lo_profiles
  ADD CONSTRAINT lo_profiles_free_calculator_slug_format CHECK (free_calculator_slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$');
ALTER TABLE public.lo_profiles DROP CONSTRAINT IF EXISTS lo_profiles_nmls_verified_id_format;
ALTER TABLE public.lo_profiles
  ADD CONSTRAINT lo_profiles_nmls_verified_id_format CHECK (nmls_verified_id IS NULL OR nmls_verified_id ~ '^\d{1,12}$');
ALTER TABLE public.lo_profiles DROP CONSTRAINT IF EXISTS lo_profiles_nmls_check_result_values;
ALTER TABLE public.lo_profiles
  ADD CONSTRAINT lo_profiles_nmls_check_result_values CHECK (
    nmls_check_result IS NULL
    OR nmls_check_result IN ('verified', 'mismatch', 'not_found', 'unavailable', 'duplicate')
  );

-- Pages Mark already verified by hand keep working: copy their NMLS ID into
-- nmls_verified_id. Billing-exempt samples are skipped. When two profiles
-- share an ID, only the oldest gets it; the other needs support.
UPDATE public.lo_profiles AS p
SET nmls_verified_id = btrim(p.individual_nmls_id),
    nmls_verified_at = COALESCE(p.nmls_verified_at, NOW()),
    nmls_check_result = 'verified',
    nmls_checked_at = COALESCE(p.nmls_checked_at, NOW())
WHERE p.nmls_manually_verified IS TRUE
  AND p.billing_exempt IS NOT TRUE
  AND p.nmls_verified_id IS NULL
  AND btrim(coalesce(p.individual_nmls_id, '')) ~ '^\d{1,12}$'
  AND NOT EXISTS (
    SELECT 1 FROM public.lo_profiles AS other
    WHERE other.id <> p.id
      AND btrim(coalesce(other.individual_nmls_id, '')) = btrim(p.individual_nmls_id)
      AND (other.nmls_verified_id IS NOT NULL OR (other.nmls_manually_verified IS TRUE AND other.created_at < p.created_at))
  );

-- One verified NMLS ID backs at most one profile.
CREATE UNIQUE INDEX IF NOT EXISTS lo_profiles_nmls_verified_id_key
  ON public.lo_profiles (nmls_verified_id)
  WHERE nmls_verified_id IS NOT NULL;

-- Effective verification: an automated match on the current NMLS ID, or the
-- support override.
CREATE OR REPLACE FUNCTION lo_profile_nmls_verified(
  p_manually_verified BOOLEAN,
  p_verified_id TEXT,
  p_individual_nmls_id TEXT
)
RETURNS BOOLEAN
LANGUAGE sql
IMMUTABLE
SET search_path = pg_temp
AS $$
  SELECT p_manually_verified IS TRUE
    OR (
      p_verified_id IS NOT NULL
      AND p_verified_id = btrim(coalesce(p_individual_nmls_id, ''))
    );
$$;

CREATE TABLE IF NOT EXISTS lo_nmls_checks (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  profile_id UUID REFERENCES lo_profiles(id) ON DELETE SET NULL,
  nmls_id TEXT NOT NULL,
  submitted_name TEXT NOT NULL,
  result TEXT NOT NULL,
  matched_name TEXT,
  source TEXT NOT NULL,
  checked_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  CONSTRAINT lo_nmls_checks_nmls_format CHECK (nmls_id ~ '^\d{1,12}$'),
  CONSTRAINT lo_nmls_checks_result_values CHECK (
    result IN ('verified', 'mismatch', 'not_found', 'unavailable', 'duplicate')
  ),
  CONSTRAINT lo_nmls_checks_name_length CHECK (char_length(submitted_name) <= 120),
  CONSTRAINT lo_nmls_checks_matched_length CHECK (matched_name IS NULL OR char_length(matched_name) <= 120),
  CONSTRAINT lo_nmls_checks_source_length CHECK (char_length(source) <= 60)
);

CREATE INDEX IF NOT EXISTS lo_nmls_checks_profile_idx
  ON lo_nmls_checks (profile_id, checked_at DESC);

CREATE TABLE IF NOT EXISTS lo_flyer_usage (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  nmls_id TEXT NOT NULL,
  profile_id UUID REFERENCES lo_profiles(id) ON DELETE SET NULL,
  property_page_id UUID REFERENCES lo_property_pages(id) ON DELETE SET NULL,
  charge TEXT NOT NULL,
  amount_cents INTEGER NOT NULL,
  stripe_ref TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  CONSTRAINT lo_flyer_usage_nmls_format CHECK (nmls_id ~ '^\d{1,12}$'),
  CONSTRAINT lo_flyer_usage_charge_values CHECK (charge IN ('free', 'credit', 'card')),
  CONSTRAINT lo_flyer_usage_amount CHECK (
    (charge = 'card' AND amount_cents = 200 AND stripe_ref IS NOT NULL)
    OR (charge IN ('free', 'credit') AND amount_cents = 0 AND stripe_ref IS NULL)
  )
);

CREATE INDEX IF NOT EXISTS lo_flyer_usage_nmls_idx
  ON lo_flyer_usage (nmls_id, charge);
CREATE UNIQUE INDEX IF NOT EXISTS lo_flyer_usage_stripe_ref_key
  ON lo_flyer_usage (stripe_ref)
  WHERE stripe_ref IS NOT NULL;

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
      NEW.billing_exempt := FALSE;
      NEW.subscription_status := NULL;
      NEW.hide_powered_by := FALSE;
      NEW.company_attested_at := NULL;
      NEW.company_attestation_text := NULL;
      NEW.nmls_verified_id := NULL;
      NEW.nmls_verified_at := NULL;
      NEW.nmls_check_result := NULL;
      NEW.nmls_checked_at := NULL;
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

DROP TRIGGER IF EXISTS lo_profiles_lock_owner_fields ON lo_profiles;
CREATE TRIGGER lo_profiles_lock_owner_fields
  BEFORE INSERT OR UPDATE ON lo_profiles
  FOR EACH ROW
  EXECUTE FUNCTION lo_profiles_lock_owner_fields();

-- Publishes one flyer for a paid, NMLS-verified profile.
-- charge_kind 'free': refuses (LF001) when this NMLS ID used its 2 free flyers.
-- charge_kind 'credit': spends 200 cents of legacy credit; refuses (LF001) when short.
-- charge_kind 'card': needs the succeeded $2 PaymentIntent id.
-- The advisory lock serializes flyers for one NMLS ID across every profile.
CREATE OR REPLACE FUNCTION lo_publish_flyer(
  target_id UUID,
  flyer_data JSONB,
  charge_kind TEXT,
  payment_ref TEXT DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  nmls TEXT;
  exempt BOOLEAN;
  status TEXT;
  used INTEGER;
  bal INTEGER;
  page_id UUID;
BEGIN
  SELECT p.nmls_verified_id, p.billing_exempt, p.subscription_status
  INTO nmls, exempt, status
  FROM public.lo_profiles AS p
  WHERE p.id = target_id
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'profile not found' USING ERRCODE = 'P0002';
  END IF;
  IF exempt IS TRUE THEN
    RAISE EXCEPTION 'sample pages do not use flyer pricing' USING ERRCODE = 'P0001';
  END IF;
  IF status IS DISTINCT FROM 'active' THEN
    RAISE EXCEPTION 'flyers need the paid plan' USING ERRCODE = 'P0001';
  END IF;
  IF nmls IS NULL OR nmls !~ '^\d{1,12}$' THEN
    RAISE EXCEPTION 'nmls not verified' USING ERRCODE = 'P0001';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended('lo_flyer_nmls:' || nmls, 0));

  IF charge_kind = 'free' THEN
    SELECT count(*) INTO used
    FROM public.lo_flyer_usage
    WHERE nmls_id = nmls AND charge = 'free';
    IF used >= 2 THEN
      RAISE EXCEPTION 'free flyers used' USING ERRCODE = 'LF001';
    END IF;
  ELSIF charge_kind = 'credit' THEN
    SELECT COALESCE(SUM(amount_cents), 0) INTO bal
    FROM public.lo_credit_ledger
    WHERE profile_id = target_id;
    IF bal < 200 THEN
      RAISE EXCEPTION 'legacy credit used' USING ERRCODE = 'LF001';
    END IF;
  ELSIF charge_kind = 'card' THEN
    IF payment_ref IS NULL OR payment_ref !~ '^pi_[A-Za-z0-9_]+$' THEN
      RAISE EXCEPTION 'payment missing' USING ERRCODE = '22023';
    END IF;
  ELSE
    RAISE EXCEPTION 'unknown charge kind' USING ERRCODE = '22023';
  END IF;

  page_id := uuid_generate_v4();
  INSERT INTO public.lo_property_pages (id, profile_id, published_at, expires_at, flyer)
  VALUES (page_id, target_id, NOW(), NOW() + INTERVAL '45 days', flyer_data);
  IF charge_kind = 'credit' THEN
    INSERT INTO public.lo_credit_ledger (profile_id, amount_cents, reason, property_page_id)
    VALUES (target_id, -200, 'property_page', page_id);
  END IF;
  INSERT INTO public.lo_flyer_usage (nmls_id, profile_id, property_page_id, charge, amount_cents, stripe_ref)
  VALUES (
    nmls,
    target_id,
    page_id,
    charge_kind,
    CASE WHEN charge_kind = 'card' THEN 200 ELSE 0 END,
    CASE WHEN charge_kind = 'card' THEN payment_ref ELSE NULL END
  );
  RETURN page_id;
END;
$$;

-- The credit-pack era is over. Flyers go through lo_publish_flyer only.
DROP FUNCTION IF EXISTS lo_debit_property_page(UUID, JSONB);
DROP FUNCTION IF EXISTS lo_debit_property_page(UUID);
DROP FUNCTION IF EXISTS lo_claim_top_up(UUID);
DROP FUNCTION IF EXISTS lo_release_top_up(UUID);
UPDATE public.lo_billing SET auto_top_up = FALSE WHERE auto_top_up IS TRUE;

ALTER TABLE lo_nmls_checks ENABLE ROW LEVEL SECURITY;
ALTER TABLE lo_flyer_usage ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Owners select own nmls checks" ON lo_nmls_checks;
CREATE POLICY "Owners select own nmls checks"
  ON lo_nmls_checks
  FOR SELECT
  TO authenticated
  USING (profile_id IS NOT NULL AND lo_profile_owned_by_current_user(profile_id));

REVOKE ALL ON TABLE lo_nmls_checks FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE lo_nmls_checks TO authenticated;
GRANT ALL ON TABLE lo_nmls_checks TO service_role;

-- Free flyer counts span accounts, so only the service role reads usage.
REVOKE ALL ON TABLE lo_flyer_usage FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE lo_flyer_usage TO service_role;

REVOKE ALL ON FUNCTION lo_profile_nmls_verified(BOOLEAN, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION lo_profile_nmls_verified(BOOLEAN, TEXT, TEXT) TO anon, authenticated, service_role;
REVOKE ALL ON FUNCTION lo_profile_is_publishable(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION lo_profile_is_publishable(UUID) TO anon, authenticated, service_role;
REVOKE ALL ON FUNCTION lo_profiles_lock_owner_fields() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION lo_profiles_lock_owner_fields() TO authenticated, service_role;
REVOKE ALL ON FUNCTION lo_publish_flyer(UUID, JSONB, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION lo_publish_flyer(UUID, JSONB, TEXT, TEXT) TO service_role;
