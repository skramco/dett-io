-- Free listing insights for Realtors. Paste after lib/supabase/lo-flyers.sql
-- (and the later lo-*.sql files). Safe to run more than once.
--
-- A listing agent signs in with a 6-digit code mailed to the agent email that
-- a loan officer's flyer already shows. They then see, read-only, which flyers
-- promote their listings, which loan officers made them, and how many times
-- each flyer was viewed. Nothing is stored about buyers: views come from
-- lo_page_events, which keeps no IP address, user agent or cookie.
--
-- The license number is never proof of identity. It only widens the match to
-- flyers that show the same agent name and license as a flyer that already
-- matched the signed-in email.
--
-- Every table here is service-role only.
--
-- Flyers of loan officers deleted at /admin (lo-delete.sql) are skipped.

ALTER TABLE public.lo_property_pages ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP WITH TIME ZONE;

-- One row per code mailed. The code itself is stored only as a salted hash.
CREATE TABLE IF NOT EXISTS realtor_sign_in_codes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email TEXT NOT NULL,
  code_salt TEXT NOT NULL,
  code_hash TEXT NOT NULL,
  sent_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  failed_attempts INTEGER NOT NULL DEFAULT 0,
  invalidated_at TIMESTAMP WITH TIME ZONE,
  CONSTRAINT realtor_sign_in_codes_email_lower CHECK (email = lower(email))
);

CREATE INDEX IF NOT EXISTS realtor_sign_in_codes_email_idx
  ON realtor_sign_in_codes (email, sent_at DESC);

-- Signed-in browsers. The cookie holds a random token; only its SHA-256 is stored.
CREATE TABLE IF NOT EXISTS realtor_sessions (
  token_hash TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  CONSTRAINT realtor_sessions_email_lower CHECK (email = lower(email)),
  CONSTRAINT realtor_sessions_lifetime CHECK (expires_at > created_at)
);

CREATE INDEX IF NOT EXISTS realtor_sessions_expires_idx ON realtor_sessions (expires_at);

ALTER TABLE realtor_sign_in_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE realtor_sessions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE realtor_sign_in_codes FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE realtor_sessions FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE realtor_sign_in_codes TO service_role;
GRANT ALL ON TABLE realtor_sessions TO service_role;

-- Finds flyers by the Realtor email shown on them.
CREATE INDEX IF NOT EXISTS lo_property_pages_realtor_email_idx
  ON lo_property_pages ((lower(btrim(flyer->'realtor'->>'email'))))
  WHERE flyer IS NOT NULL;

-- Counts views per flyer.
CREATE INDEX IF NOT EXISTS lo_page_events_property_page_idx
  ON lo_page_events (property_page_id, kind)
  WHERE property_page_id IS NOT NULL;

-- The flyers that promote one listing agent's listings, newest first, with
-- the loan officer who made each one and its view counts.
CREATE OR REPLACE FUNCTION realtor_listing_flyers(agent_email TEXT)
RETURNS TABLE (
  page_id UUID,
  published_at TIMESTAMP WITH TIME ZONE,
  expires_at TIMESTAMP WITH TIME ZONE,
  flyer JSONB,
  lo_slug TEXT,
  lo_name TEXT,
  lo_company TEXT,
  lo_nmls_id TEXT,
  lo_photo_url TEXT,
  lo_published BOOLEAN,
  views BIGINT,
  qr_views BIGINT,
  views_30d BIGINT,
  last_view_at TIMESTAMP WITH TIME ZONE
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  WITH by_email AS (
    SELECT p.id, p.flyer
    FROM public.lo_property_pages p
    WHERE p.flyer IS NOT NULL
      AND p.deleted_at IS NULL
      AND lower(btrim(p.flyer->'realtor'->>'email')) = lower(btrim(agent_email))
  ),
  agents AS (
    SELECT DISTINCT
      upper(regexp_replace(flyer->'realtor'->>'license', '[^A-Za-z0-9]', '', 'g')) AS license,
      lower(regexp_replace(btrim(flyer->'realtor'->>'name'), '\s+', ' ', 'g')) AS name
    FROM by_email
    WHERE coalesce(btrim(flyer->'realtor'->>'license'), '') <> ''
      AND coalesce(btrim(flyer->'realtor'->>'name'), '') <> ''
  ),
  matched AS (
    SELECT id FROM by_email
    UNION
    SELECT p.id
    FROM public.lo_property_pages p
    JOIN agents a
      ON upper(regexp_replace(p.flyer->'realtor'->>'license', '[^A-Za-z0-9]', '', 'g')) = a.license
     AND lower(regexp_replace(btrim(p.flyer->'realtor'->>'name'), '\s+', ' ', 'g')) = a.name
    WHERE p.flyer IS NOT NULL AND p.deleted_at IS NULL AND a.license <> ''
  )
  SELECT
    p.id,
    p.published_at,
    p.expires_at,
    p.flyer,
    pr.slug,
    pr.full_name,
    coalesce(nullif(btrim(pr.company_dba), ''), pr.company_legal_name),
    pr.individual_nmls_id,
    pr.photo_url,
    pr.published,
    coalesce(ev.views, 0),
    coalesce(ev.qr_views, 0),
    coalesce(ev.views_30d, 0),
    ev.last_view_at
  FROM matched m
  JOIN public.lo_property_pages p ON p.id = m.id
  JOIN public.lo_profiles pr ON pr.id = p.profile_id
  LEFT JOIN LATERAL (
    SELECT
      count(*) AS views,
      count(*) FILTER (WHERE e.source = 'qr') AS qr_views,
      count(*) FILTER (WHERE e.created_at > NOW() - INTERVAL '30 days') AS views_30d,
      max(e.created_at) AS last_view_at
    FROM public.lo_page_events e
    WHERE e.property_page_id = p.id AND e.kind = 'flyer_view'
  ) ev ON TRUE
  ORDER BY p.published_at DESC
  LIMIT 500;
$$;

REVOKE ALL ON FUNCTION realtor_listing_flyers(TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION realtor_listing_flyers(TEXT) TO service_role;

-- True when at least one flyer shows this agent email. Used before mailing a
-- code, so Dett never mails strangers.
CREATE OR REPLACE FUNCTION realtor_email_has_flyers(agent_email TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.lo_property_pages p
    WHERE p.flyer IS NOT NULL
      AND p.deleted_at IS NULL
      AND lower(btrim(p.flyer->'realtor'->>'email')) = lower(btrim(agent_email))
  );
$$;

REVOKE ALL ON FUNCTION realtor_email_has_flyers(TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION realtor_email_has_flyers(TEXT) TO service_role;
