-- ENG-610 saved calculator results and optional visitor follow-up.
-- Paste this file into the Supabase SQL editor. Safe to run more than once.
--
-- lo_shared_results stores a calculator id, its inputs, and the profile id.
-- It does not store visitor name, email, or phone.
-- lo_result_leads stores contact details only after the visitor checks the box.
--
-- Inserts happen in the Next.js server routes with the service role.
-- anon cannot read or write either table.
-- authenticated users can SELECT rows for a profile they own, and cannot insert.
-- There is no public read.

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
