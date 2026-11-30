-- Sample loan officer profiles. Run in the Supabase SQL editor after schema.sql.
-- Safe to re-run: existing slugs and picks are left as they are.
--
-- Automated NMLS Consumer Access checks, monthly re-checks, and setup-UI
-- publish gating are step 2. Step 1 sets nmls_manually_verified by hand.
-- The names, companies, addresses, phones, and NMLS IDs below are fictional.
--
-- casey-rivera is complete, manually verified, published, and billing_exempt,
-- so the anon key can read it without a Stripe customer.
-- jordan-hale-draft is unpublished, unverified, and incomplete (no phone, and
-- California is licensed with no disclosure line), so RLS hides that profile
-- and its picks. It is also billing_exempt so the sample does not need Stripe.
-- company_dba is NULL on the draft because that sample company has no DBA.

INSERT INTO lo_profiles (
  id,
  slug,
  full_name,
  photo_url,
  tagline,
  individual_nmls_id,
  company_legal_name,
  company_dba,
  company_nmls_id,
  address,
  phone,
  email,
  preapproval_url,
  primary_color,
  licensed_states,
  state_disclosures,
  equal_housing_variant,
  nmls_manually_verified,
  published,
  billing_exempt
) VALUES
(
  '11111111-1111-4111-8111-111111111111',
  'casey-rivera',
  'Casey Rivera',
  NULL,
  'Sample loan officer page. Not a real originator.',
  '0000001',
  'Fictional Harbor Mortgage LLC',
  'Harbor Home Loans',
  '0000002',
  '100 Sample Street, Suite 200, Austin, TX 78701',
  '512-555-0199',
  'casey.rivera@example.com',
  'https://example.com/preapproval/casey-rivera',
  '#196bc0',
  ARRAY['TX', 'CO'],
  jsonb_build_object(
    'TX', 'Sample Texas licensing line for fictional Casey Rivera, NMLS 0000001, of Fictional Harbor Mortgage LLC, company NMLS 0000002. Not a real license.',
    'CO', 'Sample Colorado licensing line for fictional Casey Rivera, NMLS 0000001, of Fictional Harbor Mortgage LLC, company NMLS 0000002. Not a real license.'
  ),
  'opportunity',
  TRUE,
  TRUE,
  TRUE
),
(
  '22222222-2222-4222-8222-222222222222',
  'jordan-hale-draft',
  'Jordan Hale',
  NULL,
  'Unpublished sample. The anon key must not see this row.',
  '0000003',
  'Fictional Cedar Lending LLC',
  NULL,
  '0000004',
  '200 Sample Avenue, Denver, CO 80202',
  NULL,
  'jordan.hale@example.com',
  NULL,
  '#196bc0',
  ARRAY['TX', 'CA'],
  jsonb_build_object(
    'TX', 'Sample Texas line only. California is listed as licensed and has no disclosure, so this draft stays private.'
  ),
  'lender',
  FALSE,
  FALSE,
  TRUE
)
ON CONFLICT (slug) DO NOTHING;

-- Re-runs skip the insert above. Keep both sample rows exempt.
UPDATE lo_profiles
SET billing_exempt = TRUE
WHERE slug IN ('casey-rivera', 'jordan-hale-draft');

-- Public profile: Affordability first, then seven more catalog calculators.
INSERT INTO lo_profile_calculators (profile_id, calculator_slug, sort_order)
SELECT p.id, picks.calculator_slug, picks.sort_order
FROM lo_profiles AS p
JOIN (
  VALUES
    ('casey-rivera', 'affordability', 0),
    ('casey-rivera', 'mortgage-cost', 1),
    ('casey-rivera', 'rent-vs-buy', 2),
    ('casey-rivera', 'refinance', 3),
    ('casey-rivera', 'dti', 4),
    ('casey-rivera', 'closing-costs', 5),
    ('casey-rivera', 'fha', 6),
    ('casey-rivera', 'va', 7),
    ('jordan-hale-draft', 'affordability', 0),
    ('jordan-hale-draft', 'mortgage-cost', 1)
) AS picks(slug, calculator_slug, sort_order)
  ON picks.slug = p.slug
ON CONFLICT (profile_id, calculator_slug) DO NOTHING;
