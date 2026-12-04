-- Dett.io: count taps on the apply, Call, and Email buttons.
-- Paste into the Supabase SQL editor once. Safe to run again.
-- Adds three event kinds to lo_page_events. Like every other event, a tap
-- stores only the page and the kind: no IP, user agent, or borrower data.

ALTER TABLE lo_page_events DROP CONSTRAINT IF EXISTS lo_page_events_kind;
ALTER TABLE lo_page_events ADD CONSTRAINT lo_page_events_kind CHECK (
  kind IN ('page_view', 'calculator_open', 'share', 'lead', 'flyer_view', 'qr_scan', 'apply_click', 'call_click', 'email_click')
);
