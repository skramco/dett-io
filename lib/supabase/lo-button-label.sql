-- LO apply button text. Paste after lib/supabase/lo-free-tier.sql.
-- Safe to run more than once. NULL means the default "Get pre-approved".
-- The app also rejects wording that promises approval, rates or speed.
ALTER TABLE lo_profiles ADD COLUMN IF NOT EXISTS preapproval_label TEXT;

ALTER TABLE lo_profiles DROP CONSTRAINT IF EXISTS lo_profiles_preapproval_label_length;
ALTER TABLE lo_profiles
  ADD CONSTRAINT lo_profiles_preapproval_label_length
  CHECK (preapproval_label IS NULL OR char_length(preapproval_label) BETWEEN 1 AND 30);
