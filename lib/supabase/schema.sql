-- Dett Database Schema
-- Run this in your Supabase SQL editor

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Calculator Sessions Table
CREATE TABLE calculator_sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  calculator_type TEXT NOT NULL,
  session_data JSONB NOT NULL DEFAULT '{}',
  anonymous_id TEXT,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  CONSTRAINT check_user_or_anonymous CHECK (
    (user_id IS NOT NULL AND anonymous_id IS NULL) OR
    (user_id IS NULL AND anonymous_id IS NOT NULL)
  )
);

-- Scenarios Table (for A/B/C comparisons)
CREATE TABLE scenarios (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  session_id UUID NOT NULL REFERENCES calculator_sessions(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  inputs JSONB NOT NULL DEFAULT '{}',
  results JSONB NOT NULL DEFAULT '{}'
);

-- Indexes for performance
CREATE INDEX idx_calculator_sessions_anonymous_id ON calculator_sessions(anonymous_id);
CREATE INDEX idx_calculator_sessions_user_id ON calculator_sessions(user_id);
CREATE INDEX idx_calculator_sessions_type ON calculator_sessions(calculator_type);
CREATE INDEX idx_scenarios_session_id ON scenarios(session_id);

-- Row Level Security (RLS)
ALTER TABLE calculator_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE scenarios ENABLE ROW LEVEL SECURITY;

-- RLS Policies for calculator_sessions
-- Allow anonymous users to create sessions
CREATE POLICY "Allow anonymous insert" ON calculator_sessions
  FOR INSERT
  WITH CHECK (anonymous_id IS NOT NULL);

-- Allow anonymous users to read their own sessions
CREATE POLICY "Allow anonymous read own" ON calculator_sessions
  FOR SELECT
  USING (anonymous_id IS NOT NULL);

-- Allow anonymous users to update their own sessions
CREATE POLICY "Allow anonymous update own" ON calculator_sessions
  FOR UPDATE
  USING (anonymous_id IS NOT NULL);

-- Allow authenticated users to read their own sessions
CREATE POLICY "Allow authenticated read own" ON calculator_sessions
  FOR SELECT
  USING (auth.uid() = user_id);

-- Allow authenticated users to insert their own sessions
CREATE POLICY "Allow authenticated insert own" ON calculator_sessions
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Allow authenticated users to update their own sessions
CREATE POLICY "Allow authenticated update own" ON calculator_sessions
  FOR UPDATE
  USING (auth.uid() = user_id);

-- RLS Policies for scenarios
-- Allow read access to scenarios if user has access to parent session
CREATE POLICY "Allow read scenarios" ON scenarios
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM calculator_sessions
      WHERE calculator_sessions.id = scenarios.session_id
      AND (
        calculator_sessions.user_id = auth.uid()
        OR calculator_sessions.anonymous_id IS NOT NULL
      )
    )
  );

-- Allow insert scenarios if user has access to parent session
CREATE POLICY "Allow insert scenarios" ON scenarios
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM calculator_sessions
      WHERE calculator_sessions.id = scenarios.session_id
      AND (
        calculator_sessions.user_id = auth.uid()
        OR calculator_sessions.anonymous_id IS NOT NULL
      )
    )
  );

-- Allow update scenarios if user has access to parent session
CREATE POLICY "Allow update scenarios" ON scenarios
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM calculator_sessions
      WHERE calculator_sessions.id = scenarios.session_id
      AND (
        calculator_sessions.user_id = auth.uid()
        OR calculator_sessions.anonymous_id IS NOT NULL
      )
    )
  );

-- Allow delete scenarios if user has access to parent session
CREATE POLICY "Allow delete scenarios" ON scenarios
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM calculator_sessions
      WHERE calculator_sessions.id = scenarios.session_id
      AND (
        calculator_sessions.user_id = auth.uid()
        OR calculator_sessions.anonymous_id IS NOT NULL
      )
    )
  );

-- Embed load counts (privacy-respecting: referring domain + calculator only, no PII)
CREATE TABLE IF NOT EXISTS embed_loads (
  id BIGSERIAL PRIMARY KEY,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  calculator_slug TEXT NOT NULL,
  referring_domain TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_embed_loads_domain ON embed_loads(referring_domain);
CREATE INDEX IF NOT EXISTS idx_embed_loads_created_at ON embed_loads(created_at);
CREATE INDEX IF NOT EXISTS idx_embed_loads_slug ON embed_loads(calculator_slug);

ALTER TABLE embed_loads ENABLE ROW LEVEL SECURITY;

-- Anyone can record a load (fired from the public embed widget). Nobody can read via anon.
CREATE POLICY "Allow anonymous insert embed loads" ON embed_loads
  FOR INSERT
  WITH CHECK (true);

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to automatically update updated_at
CREATE TRIGGER update_calculator_sessions_updated_at
  BEFORE UPDATE ON calculator_sessions
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Loan officer profiles for /lo/<slug>.
-- nmls_manually_verified is set by hand in the SQL editor after a Consumer
-- Access review. lo_profiles_lock_owner_fields keeps a signed-in owner from
-- setting that flag. published defaults to false, so a verified complete
-- draft stays private until the owner publishes.
-- A public page also needs billing_exempt (seeded samples) or
-- subscription_status = 'active'. lo_billing stores the Stripe customer,
-- subscription, status, and period. Card numbers are not stored.
-- Automated NMLS Consumer Access lookups and monthly re-checks are step 2.
-- anon can read only publishable rows.
-- Sample rows: lib/supabase/seed-lo-profiles.sql
-- On a database that already has these tables, paste
-- lib/supabase/lo-billing.sql after lib/supabase/lo-publish.sql.
-- lib/supabase/lo-attestation.sql installs the same owner lock, so either
-- file can be pasted last.
-- If the ENG-605 owner policies are missing, also paste
-- lib/supabase/lo-owner-auth.sql.
-- ENG-676: paste lib/supabase/lo-free-tier.sql after this file and after
-- every file above. It adds the free plan, the one-time NMLS check, flyer
-- usage keyed by NMLS ID, and replaces the owner lock and publish rule.
-- company_attested_at and company_attestation_text are set by the publish
-- route with the service role. lo_profiles_lock_owner_fields keeps a
-- signed-in owner from writing them. Changing the company legal name, DBA,
-- company NMLS, or licensed states clears both and unpublishes the row.
CREATE TABLE IF NOT EXISTS lo_profiles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  -- Lowercase URL slug, unique. Served at /lo/<slug>.
  slug TEXT NOT NULL,
  full_name TEXT,
  photo_url TEXT,
  -- Public role line. Owners can change it. Empty is not allowed.
  title TEXT NOT NULL DEFAULT 'Loan Officer',
  logo_url TEXT,
  tagline TEXT,
  individual_nmls_id TEXT,
  company_legal_name TEXT,
  -- NULL only when the company has no DBA. SQL cannot tell "no DBA" from
  -- "DBA not entered yet", so this stays nullable and is not a publish check.
  company_dba TEXT,
  company_nmls_id TEXT,
  address TEXT,
  phone TEXT,
  email TEXT,
  preapproval_url TEXT,
  preapproval_label TEXT CHECK (preapproval_label IS NULL OR char_length(preapproval_label) BETWEEN 1 AND 30),
  primary_color TEXT,
  licensed_states TEXT[] NOT NULL DEFAULT '{}',
  -- State code -> licensing-line text. Public rows need one non-empty line
  -- for every code in licensed_states.
  state_disclosures JSONB NOT NULL DEFAULT '{}',
  equal_housing_variant TEXT NOT NULL,
  nmls_manually_verified BOOLEAN NOT NULL DEFAULT FALSE,
  -- Owner turns this on from the editor. Default false, so a verified
  -- complete draft stays private until they publish.
  published BOOLEAN NOT NULL DEFAULT FALSE,
  -- Seeded sample pages stay public without a Stripe customer.
  -- Signed-in owners cannot change this.
  billing_exempt BOOLEAN NOT NULL DEFAULT FALSE,
  -- Copy of lo_billing.status. Only 'active' makes a non-exempt page public.
  -- Signed-in owners cannot change this.
  subscription_status TEXT,
  -- True only when an active subscription includes Remove branding.
  -- Hides "Powered by Dett.io". The not-a-lender line is not stored here.
  -- Signed-in owners cannot change this.
  hide_powered_by BOOLEAN NOT NULL DEFAULT FALSE,
  -- Set by the publish route when the owner attests. Owners cannot write it.
  company_attested_at TIMESTAMP WITH TIME ZONE,
  -- Exact attestation sentence stored with company_attested_at.
  -- Owners cannot write it.
  company_attestation_text TEXT,
  -- Auth user who claimed this page. At most one profile per user.
  owner_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  CONSTRAINT lo_profiles_slug_format CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  CONSTRAINT lo_profiles_slug_key UNIQUE (slug),
  CONSTRAINT lo_profiles_equal_housing_variant CHECK (
    equal_housing_variant IN ('opportunity', 'lender')
  ),
  CONSTRAINT lo_profiles_state_disclosures_object CHECK (
    jsonb_typeof(state_disclosures) = 'object'
  ),
  CONSTRAINT lo_profiles_title_length CHECK (char_length(title) BETWEEN 1 AND 60)
);

-- One auth user owns at most one profile. Unclaimed rows (NULL) may repeat.
DROP INDEX IF EXISTS lo_profiles_owner_user_id_idx;
CREATE UNIQUE INDEX IF NOT EXISTS lo_profiles_owner_user_id_key ON lo_profiles (owner_user_id);

-- Databases created before billing get the columns here. Fresh CREATE TABLE
-- already includes them, so these adds are no-ops there.
ALTER TABLE public.lo_profiles
  ADD COLUMN IF NOT EXISTS billing_exempt BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE public.lo_profiles
  ADD COLUMN IF NOT EXISTS subscription_status TEXT;
ALTER TABLE public.lo_profiles
  ADD COLUMN IF NOT EXISTS hide_powered_by BOOLEAN NOT NULL DEFAULT FALSE;

-- Job title and company logo. Fresh CREATE TABLE already includes them.
ALTER TABLE public.lo_profiles
  ADD COLUMN IF NOT EXISTS title TEXT NOT NULL DEFAULT 'Loan Officer';
ALTER TABLE public.lo_profiles
  ADD COLUMN IF NOT EXISTS logo_url TEXT;
ALTER TABLE public.lo_profiles DROP CONSTRAINT IF EXISTS lo_profiles_title_length;
ALTER TABLE public.lo_profiles
  ADD CONSTRAINT lo_profiles_title_length CHECK (char_length(title) BETWEEN 1 AND 60);

-- Company-approval attestation. Fresh CREATE TABLE already includes these.
ALTER TABLE public.lo_profiles
  ADD COLUMN IF NOT EXISTS company_attested_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE public.lo_profiles
  ADD COLUMN IF NOT EXISTS company_attestation_text TEXT;

-- Known sample slugs stay public without a Stripe subscription.
UPDATE public.lo_profiles
SET billing_exempt = TRUE
WHERE slug IN ('casey-rivera', 'jordan-hale-draft');

-- Calculators an LO shows, in display order.
-- calculator_slug must be one of the 16 catalog slugs in lib/embed/catalog.ts
-- (EMBED_CALCULATOR_SLUGS). Keep this CHECK in sync with that list.
-- Application-level check: isCatalogCalculatorSlug() in lib/lo/profile.ts.
-- Affordability is locked to sort_order 0. It is required for a public page;
-- that requirement is lo_profile_is_publishable() below and
-- isLoProfilePublishable() in lib/lo/profile.ts (draft rows may omit it).
CREATE TABLE IF NOT EXISTS lo_profile_calculators (
  profile_id UUID NOT NULL REFERENCES lo_profiles(id) ON DELETE CASCADE,
  calculator_slug TEXT NOT NULL,
  sort_order INTEGER NOT NULL,
  CONSTRAINT lo_profile_calculators_pkey PRIMARY KEY (profile_id, calculator_slug),
  CONSTRAINT lo_profile_calculators_sort_order_key UNIQUE (profile_id, sort_order),
  CONSTRAINT lo_profile_calculators_known_slug CHECK (
    calculator_slug IN (
      'mortgage-cost',
      'affordability',
      'down-payment',
      'rent-vs-buy',
      'refinance',
      'cash-out-refi',
      'recast-vs-refi',
      'loan-timeline',
      'payoff',
      'interest-sensitivity',
      'amortization',
      'dti',
      'closing-costs',
      'pmi',
      'fha',
      'va'
    )
  ),
  CONSTRAINT lo_profile_calculators_affordability_first CHECK (
    (calculator_slug = 'affordability' AND sort_order = 0)
    OR (calculator_slug <> 'affordability' AND sort_order > 0)
  )
);

-- Required fields, disclosures, and manual verification. Ignores published.
-- search_path is pg_temp only; pg_catalog stays visible for unnest and btrim.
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

-- Reads picks as the function owner so RLS cannot hide Affordability from the check.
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

-- One-time backfill for databases created before the published column.
-- Rows that were already public stay public. Later runs skip this, so an
-- owner who unpublishes is not published again.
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

-- Stripe customer, subscription, and period for one loan officer page.
-- The webhook writes this with the service role. Owners can read their row.
-- They cannot insert or update it. Card numbers are not stored.
-- lo_billing_copy_status copies status onto lo_profiles.subscription_status.
CREATE TABLE IF NOT EXISTS lo_billing (
  profile_id UUID PRIMARY KEY REFERENCES lo_profiles(id) ON DELETE CASCADE,
  owner_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  stripe_customer_id TEXT,
  stripe_subscription_id TEXT,
  status TEXT NOT NULL,
  current_period_start TIMESTAMP WITH TIME ZONE,
  current_period_end TIMESTAMP WITH TIME ZONE,
  cancel_at_period_end BOOLEAN NOT NULL DEFAULT FALSE,
  -- Stripe event.created in unix seconds. Older events do not replace status.
  last_event_created BIGINT NOT NULL DEFAULT 0,
  billing_period TEXT NOT NULL DEFAULT 'monthly',
  calculator_addon TEXT NOT NULL DEFAULT 'none',
  extra_calculator_qty INTEGER NOT NULL DEFAULT 0,
  remove_branding BOOLEAN NOT NULL DEFAULT FALSE,
  auto_top_up BOOLEAN NOT NULL DEFAULT TRUE,
  stripe_payment_method_id TEXT,
  top_up_failed BOOLEAN NOT NULL DEFAULT FALSE,
  top_up_started_at TIMESTAMP WITH TIME ZONE,
  pending_top_up_intent TEXT,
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

-- Databases created before v2 pricing get the plan and credit columns here.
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

-- True only when /lo/<slug> may show this profile to anonymous visitors.
-- Requires published, manual NMLS verification, required fields, a disclosure
-- line for every licensed state, Affordability at sort_order 0, and either
-- billing_exempt (seeded samples) or subscription_status active.
-- Reads as the function owner so the policies below can call it without
-- recursing through RLS. Names are schema-qualified; search_path lists public
-- before pg_temp so a caller temp table cannot shadow these tables.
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

-- Copies lo_billing.status onto the profile so the public gate can see it
-- without exposing the Stripe customer id. Service role writes lo_billing.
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

ALTER TABLE lo_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE lo_profile_calculators ENABLE ROW LEVEL SECURITY;

-- RLS is not forced. The SQL editor (table owner) and service_role (BYPASSRLS)
-- can write and can read unpublished rows.
-- anon can SELECT publishable rows only.
-- authenticated can SELECT, INSERT, and UPDATE only their own profile rows.
-- They can also DELETE their own calculator picks, except Affordability.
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

-- Ownership checks bypass RLS so a publishable row cannot authorize a write
-- to someone else's picks.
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

ALTER TABLE lo_billing ENABLE ROW LEVEL SECURITY;

-- Owners can read their billing status. They cannot write Stripe fields.
DROP POLICY IF EXISTS "Owners select own lo billing" ON lo_billing;
CREATE POLICY "Owners select own lo billing"
  ON lo_billing
  FOR SELECT
  TO authenticated
  USING (owner_user_id = auth.uid());

-- Owners can remove a calculator they turned off. They cannot delete the profile.
DROP POLICY IF EXISTS "Owners delete own lo profile calculators" ON lo_profile_calculators;
CREATE POLICY "Owners delete own lo profile calculators"
  ON lo_profile_calculators
  FOR DELETE
  TO authenticated
  USING (lo_profile_owned_by_current_user(profile_id));

-- Affordability stays on the page for signed-in owners. service_role and the
-- SQL editor can still remove a row.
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

REVOKE ALL ON TABLE lo_profiles FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE lo_profiles TO anon;
GRANT SELECT, INSERT, UPDATE ON TABLE lo_profiles TO authenticated;
REVOKE ALL ON TABLE lo_profile_calculators FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE lo_profile_calculators TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE lo_profile_calculators TO authenticated;
GRANT ALL ON TABLE lo_profiles TO service_role;
GRANT ALL ON TABLE lo_profile_calculators TO service_role;
REVOKE ALL ON TABLE lo_billing FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE lo_billing TO authenticated;
GRANT ALL ON TABLE lo_billing TO service_role;

REVOKE ALL ON FUNCTION lo_profile_fields_ready(BOOLEAN, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT[], JSONB) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION lo_profile_fields_ready(BOOLEAN, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT[], JSONB) TO anon, authenticated, service_role;
REVOKE ALL ON FUNCTION lo_profile_has_affordability_first(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION lo_profile_has_affordability_first(UUID) TO anon, authenticated, service_role;
REVOKE ALL ON FUNCTION lo_profile_is_publishable(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION lo_profile_is_publishable(UUID) TO anon, authenticated, service_role;
REVOKE ALL ON FUNCTION lo_profile_owned_by_current_user(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION lo_profile_owned_by_current_user(UUID) TO authenticated, service_role;
REVOKE ALL ON FUNCTION lo_profiles_lock_owner_fields() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION lo_profiles_lock_owner_fields() TO authenticated, service_role;
REVOKE ALL ON FUNCTION lo_profile_calculators_keep_affordability() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION lo_profile_calculators_keep_affordability() TO authenticated, service_role;
REVOKE ALL ON FUNCTION lo_billing_copy_status() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION lo_billing_copy_status() TO service_role;

DROP TRIGGER IF EXISTS update_lo_profiles_updated_at ON lo_profiles;
CREATE TRIGGER update_lo_profiles_updated_at
  BEFORE UPDATE ON lo_profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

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

-- Co-branded property flyer lookups. The same statements live in lib/supabase/lo-flyers.sql.
CREATE TABLE IF NOT EXISTS lo_flyer_lookups (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  profile_id UUID NOT NULL REFERENCES lo_profiles(id) ON DELETE CASCADE,
  address_key TEXT NOT NULL,
  draft JSONB NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  CONSTRAINT lo_flyer_lookups_draft_object CHECK (jsonb_typeof(draft) = 'object')
);

CREATE INDEX IF NOT EXISTS lo_flyer_lookups_address_idx
  ON lo_flyer_lookups (address_key, created_at DESC);
CREATE INDEX IF NOT EXISTS lo_flyer_lookups_profile_idx
  ON lo_flyer_lookups (profile_id, created_at DESC);

ALTER TABLE lo_flyer_lookups ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE lo_flyer_lookups FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE lo_flyer_lookups TO service_role;

-- Send times and failed-attempt counts for loan officer email codes.
-- The code itself stays in Supabase Auth. This is not an OTP table.
-- Only the service role can read or write it.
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

-- RentCast property facts cache (ENG-608).
-- Run this section in the Supabase SQL editor. There is no migrations folder.
-- One row per normalized address. The app reuses a row for 30 days, including
-- not-found and error rows, so a missing address is not looked up on every view.
-- When the monthly cap is already spent, a row older than 30 days can still be shown.
-- Only the Next.js server writes these tables, with SUPABASE_SERVICE_ROLE_KEY.
-- anon and authenticated have no grants. Do not put RENTCAST_API_KEY in the database.
CREATE TABLE IF NOT EXISTS property_fact_cache (
  address_key TEXT PRIMARY KEY,
  query_address TEXT NOT NULL,
  status TEXT NOT NULL,
  facts JSONB,
  fetched_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  http_status INTEGER,
  CONSTRAINT property_fact_cache_status_check CHECK (
    status IN ('ok', 'not_found', 'error')
  ),
  CONSTRAINT property_fact_cache_facts_check CHECK (
    facts IS NULL OR jsonb_typeof(facts) = 'object'
  )
);

-- One row per UTC calendar month. request_count is the number of outbound
-- RentCast GET /v1/properties calls. The hard cap is 50. Cache hits do not
-- increment this table.
CREATE TABLE IF NOT EXISTS rentcast_request_counts (
  month_key TEXT PRIMARY KEY,
  request_count INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  CONSTRAINT rentcast_request_counts_month_key_check CHECK (month_key ~ '^[0-9]{4}-[0-9]{2}$'),
  CONSTRAINT rentcast_request_counts_count_check CHECK (
    request_count >= 0 AND request_count <= 50
  )
);

-- Reserves one outbound request. Returns the new count (1-50), or 0 when the
-- month is already at 50 (the row is left unchanged in that case).
CREATE OR REPLACE FUNCTION rentcast_try_consume_request(target_month TEXT)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  new_count INTEGER;
BEGIN
  IF target_month IS NULL OR target_month !~ '^[0-9]{4}-[0-9]{2}$' THEN
    RETURN 0;
  END IF;

  INSERT INTO public.rentcast_request_counts (month_key, request_count)
  VALUES (target_month, 1)
  ON CONFLICT (month_key)
  DO UPDATE
    SET request_count = public.rentcast_request_counts.request_count + 1,
        updated_at = NOW()
    WHERE public.rentcast_request_counts.request_count < 50
  RETURNING request_count INTO new_count;

  RETURN COALESCE(new_count, 0);
END;
$$;

ALTER TABLE property_fact_cache ENABLE ROW LEVEL SECURITY;
ALTER TABLE rentcast_request_counts ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE property_fact_cache FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE rentcast_request_counts FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE property_fact_cache TO service_role;
GRANT ALL ON TABLE rentcast_request_counts TO service_role;

REVOKE ALL ON FUNCTION rentcast_try_consume_request(TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION rentcast_try_consume_request(TEXT) TO service_role;

-- ENG-610 saved calculator results and optional visitor follow-up.
-- The same statements live in lib/supabase/lo-share.sql for a standalone paste.
-- lo_shared_results stores a calculator id, its inputs, and the profile id.
-- It does not store visitor name, email, or phone.
-- lo_result_leads stores contact details only after the visitor checks the box.
-- Inserts happen in the Next.js server routes with the service role.
-- anon cannot read or write either table.
-- authenticated users can SELECT rows for a profile they own, and cannot insert.

CREATE TABLE IF NOT EXISTS lo_shared_results (
  id TEXT PRIMARY KEY,
  profile_id UUID NOT NULL REFERENCES lo_profiles(id) ON DELETE CASCADE,
  calculator_slug TEXT NOT NULL,
  inputs JSONB NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  CONSTRAINT lo_shared_results_id_check CHECK (char_length(id) >= 8 AND id ~ '^[A-Za-z0-9]+$'),
  CONSTRAINT lo_shared_results_slug_check CHECK (calculator_slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  CONSTRAINT lo_shared_results_inputs_object CHECK (jsonb_typeof(inputs) = 'object')
);

CREATE INDEX IF NOT EXISTS lo_shared_results_profile_id_idx
  ON lo_shared_results (profile_id);

CREATE TABLE IF NOT EXISTS lo_result_leads (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  profile_id UUID NOT NULL REFERENCES lo_profiles(id) ON DELETE CASCADE,
  shared_result_id TEXT NOT NULL REFERENCES lo_shared_results(id) ON DELETE CASCADE,
  visitor_name TEXT NOT NULL,
  visitor_email TEXT NOT NULL,
  visitor_phone TEXT,
  consent_text TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  CONSTRAINT lo_result_leads_name_check CHECK (btrim(visitor_name) <> ''),
  CONSTRAINT lo_result_leads_email_check CHECK (position('@' IN visitor_email) > 1),
  CONSTRAINT lo_result_leads_consent_check CHECK (btrim(consent_text) <> '')
);

CREATE INDEX IF NOT EXISTS lo_result_leads_profile_id_idx
  ON lo_result_leads (profile_id, created_at DESC);

ALTER TABLE lo_shared_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE lo_result_leads ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Owners select own shared results" ON lo_shared_results;
CREATE POLICY "Owners select own shared results"
  ON lo_shared_results
  FOR SELECT
  TO authenticated
  USING (lo_profile_owned_by_current_user(profile_id));

DROP POLICY IF EXISTS "Owners select own result leads" ON lo_result_leads;
CREATE POLICY "Owners select own result leads"
  ON lo_result_leads
  FOR SELECT
  TO authenticated
  USING (lo_profile_owned_by_current_user(profile_id));

REVOKE ALL ON TABLE lo_shared_results FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE lo_result_leads FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE lo_shared_results TO authenticated;
GRANT SELECT ON TABLE lo_result_leads TO authenticated;
GRANT ALL ON TABLE lo_shared_results TO service_role;
GRANT ALL ON TABLE lo_result_leads TO service_role;

-- Loan officer photo and logo files. Public read. Writes go through the
-- signed-in /api/lo/assets route with the service role. The same statements
-- are in lib/supabase/lo-assets.sql for a standalone run.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'lo-assets',
  'lo-assets',
  TRUE,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE
SET public = EXCLUDED.public,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Public read lo assets" ON storage.objects;
CREATE POLICY "Public read lo assets"
  ON storage.objects
  FOR SELECT
  TO public
  USING (bucket_id = 'lo-assets');

DROP POLICY IF EXISTS "Anon insert lo assets" ON storage.objects;
DROP POLICY IF EXISTS "Anon update lo assets" ON storage.objects;
DROP POLICY IF EXISTS "Anon delete lo assets" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated insert lo assets" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated update lo assets" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated delete lo assets" ON storage.objects;

-- Anonymous calculator usage events (ENG-604).
-- Paste this file into the Supabase SQL editor. It is safe to run more than once,
-- including after the earlier version that granted anon INSERT.
-- event_date is a calendar day set on the server. There is no time, IP, user agent,
-- cookie, or visitor id column.
-- Writes go through the service role only. The public anon key cannot insert or read.
-- If CREATE EXTENSION pg_cron fails, enable pg_cron under Database → Extensions
-- and run this file again.

CREATE TABLE IF NOT EXISTS calculator_events (
  id BIGSERIAL PRIMARY KEY,
  event_date DATE NOT NULL DEFAULT CURRENT_DATE,
  calculator_slug TEXT NOT NULL,
  source TEXT NOT NULL,
  referring_domain TEXT,
  inputs JSONB NOT NULL DEFAULT '{}'::jsonb,
  CONSTRAINT calculator_events_source_check CHECK (source IN ('site', 'embed', 'lo')),
  CONSTRAINT calculator_events_slug_check CHECK (
    calculator_slug IN (
      'mortgage-cost','affordability','down-payment','rent-vs-buy','refinance',
      'cash-out-refi','recast-vs-refi','loan-timeline','payoff','interest-sensitivity',
      'amortization','dti','closing-costs','pmi','fha','va'
    )
  ),
  CONSTRAINT calculator_events_inputs_object CHECK (jsonb_typeof(inputs) = 'object'),
  CONSTRAINT calculator_events_referring_domain_check CHECK (
    (
      source = 'embed'
      AND (
        referring_domain IS NULL
        OR (
          referring_domain ~ '^[a-z0-9.-]+$'
          AND referring_domain LIKE '%.%'
          AND char_length(referring_domain) <= 253
        )
      )
    )
    OR (
      source IN ('site', 'lo')
      AND referring_domain IS NULL
    )
  )
);

-- event_date is the leading column; calculator_slug has its own index below.
CREATE INDEX IF NOT EXISTS calculator_events_date_slug_idx
  ON calculator_events (event_date, calculator_slug);

CREATE INDEX IF NOT EXISTS calculator_events_calculator_slug_idx
  ON calculator_events (calculator_slug);

ALTER TABLE calculator_events ENABLE ROW LEVEL SECURITY;

-- Drop the anon insert policy if a previous run of this script created it.
DROP POLICY IF EXISTS "Allow anonymous insert calculator events" ON calculator_events;

-- No policies remain. service_role bypasses RLS. Re-running revokes the old anon grants.
REVOKE ALL ON TABLE calculator_events FROM PUBLIC, anon, authenticated;
REVOKE ALL ON SEQUENCE calculator_events_id_seq FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE calculator_events TO service_role;
GRANT ALL ON SEQUENCE calculator_events_id_seq TO service_role;

-- Ignore any client-supplied date. The stored day is always the server's current date.
CREATE OR REPLACE FUNCTION public.calculator_events_set_event_date()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.event_date := CURRENT_DATE;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS calculator_events_set_event_date ON calculator_events;
CREATE TRIGGER calculator_events_set_event_date
  BEFORE INSERT ON calculator_events
  FOR EACH ROW
  EXECUTE FUNCTION public.calculator_events_set_event_date();

CREATE EXTENSION IF NOT EXISTS pg_cron;

DO $$
BEGIN
  PERFORM cron.unschedule('purge-calculator-events-24mo');
EXCEPTION WHEN OTHERS THEN
  NULL;
END $$;

SELECT cron.schedule(
  'purge-calculator-events-24mo',
  '0 7 * * *',
  $$DELETE FROM public.calculator_events WHERE event_date < (CURRENT_DATE - INTERVAL '24 months')$$
);
