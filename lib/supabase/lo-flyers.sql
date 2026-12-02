-- Co-branded property flyers. Paste after lib/supabase/lo-billing.sql.
-- The same end state lives in lib/supabase/schema.sql and lo-billing.sql.
--
-- A flyer is a property page with an address, listing numbers, photos and a
-- Realtor block, stored as JSON in lo_property_pages.flyer. A flyer costs
-- 200 cents and stays up 45 days, then the link redirects to the LO page.
-- lo_flyer_lookups caches RentCast + RealtyAPI lookups per address for 30
-- days and rate-limits new lookups per officer. Only the service role reads
-- or writes it.

ALTER TABLE lo_property_pages ADD COLUMN IF NOT EXISTS flyer JSONB;

ALTER TABLE lo_property_pages DROP CONSTRAINT IF EXISTS lo_property_pages_flyer_object;
ALTER TABLE lo_property_pages
  ADD CONSTRAINT lo_property_pages_flyer_object CHECK (flyer IS NULL OR jsonb_typeof(flyer) = 'object');

DROP FUNCTION IF EXISTS lo_debit_property_page(UUID);

-- Serializes a flyer debit for one officer. Refuses when the balance cannot
-- cover 200 cents. Does not charge a card.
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

REVOKE ALL ON FUNCTION lo_debit_property_page(UUID, JSONB) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION lo_debit_property_page(UUID, JSONB) TO service_role;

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
