-- Dett.io admin audit log. Paste after lib/supabase/lo-button-label.sql.
-- Safe to run more than once. One row each time an admin starts or stops
-- "Edit as LO", saves a change as that LO, or is refused an action that
-- stays with the LO (payments, credits, plan changes, publishing).
-- Only the service role reads or writes it.
CREATE TABLE IF NOT EXISTS lo_admin_audit (
  id BIGSERIAL PRIMARY KEY,
  admin_email TEXT NOT NULL,
  profile_id UUID REFERENCES lo_profiles(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  detail TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  CONSTRAINT lo_admin_audit_email_length CHECK (char_length(admin_email) <= 254),
  CONSTRAINT lo_admin_audit_action_length CHECK (char_length(action) <= 60),
  CONSTRAINT lo_admin_audit_detail_length CHECK (detail IS NULL OR char_length(detail) <= 500)
);

CREATE INDEX IF NOT EXISTS lo_admin_audit_profile_idx ON lo_admin_audit (profile_id, created_at DESC);
CREATE INDEX IF NOT EXISTS lo_admin_audit_created_idx ON lo_admin_audit (created_at DESC);

ALTER TABLE lo_admin_audit ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE lo_admin_audit FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE lo_admin_audit TO service_role;
GRANT USAGE, SELECT ON SEQUENCE lo_admin_audit_id_seq TO service_role;
