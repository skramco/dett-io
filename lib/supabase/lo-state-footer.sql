-- Per-state license details for generated state footers. Paste after
-- lib/supabase/lo-button-clicks.sql. Safe to run more than once.
--
-- state_license_info holds, per state code, only what a state's advertising
-- rule needs beyond NMLS IDs, for example:
--   {"AZ": {"license_number": "BK-0901234"},
--    "CA": {"license_type": "dre", "license_number": "01234567", "individual_license_number": "02345678"},
--    "TX": {"company_website": "example.com"}}
-- The app (lib/lo/stateFooter.ts) builds state_disclosures from it on every
-- draft save, and leaves a state without a line while a required detail is
-- missing, so lo_profile_fields_ready() keeps the page from publishing.
ALTER TABLE lo_profiles ADD COLUMN IF NOT EXISTS state_license_info JSONB NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE lo_profiles DROP CONSTRAINT IF EXISTS lo_profiles_state_license_info_object;
ALTER TABLE lo_profiles
  ADD CONSTRAINT lo_profiles_state_license_info_object
  CHECK (jsonb_typeof(state_license_info) = 'object' AND pg_column_size(state_license_info) <= 16384);
