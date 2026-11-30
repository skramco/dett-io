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
