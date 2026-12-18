-- Demo data for showing Realtor listing insights.
-- Run in the Supabase SQL editor AFTER 9-realtor-insights.sql. Safe to re-run:
-- it deletes and recreates only the DEMO- flyers on casey-rivera.
--
-- What it does
--   1. casey-rivera (fictional test LO) gets the email mark+casey@dett.io and,
--      if that account exists, is linked to it so you can sign in as Casey.
--   2. Adds 9 sample flyers on casey-rivera for 3 fictional listing agents:
--        Sarah Mitchell  mark+sarah@dett.io  4 listings (1 ended)
--        David Chen      mark+david@dett.io  3 listings
--        Priya Patel     mark+priya@dett.io  2 listings
--   3. Adds made-up flyer views (some from QR scans) spread over each flyer's life.
--
-- Sample flyers have MLS numbers that start with DEMO-, say they are not real
-- homes for sale, and are kept out of search engines. No credits are charged.
--
-- BEFORE running, to sign in as Casey: sign in once at dett.io/lo/start with
-- mark+casey@dett.io, then STOP on the "claim your page" screen (do not make a
-- page) and sign out. If you skip this, the script still runs; run it again
-- after that sign-in to link the account.

DO $$
DECLARE
  casey_id uuid;
  casey_user uuid;
  page_id uuid;
  rec record;
  views int;
BEGIN
  SELECT id INTO casey_id FROM public.lo_profiles WHERE slug = 'casey-rivera';
  IF casey_id IS NULL THEN
    RAISE EXCEPTION 'casey-rivera does not exist. Run lib/supabase/seed-lo-profiles.sql first.';
  END IF;

  -- 1. Casey's email and sign-in.
  UPDATE public.lo_profiles SET email = 'mark+casey@dett.io' WHERE id = casey_id;
  SELECT id INTO casey_user FROM auth.users WHERE lower(email) = 'mark+casey@dett.io';
  IF casey_user IS NULL THEN
    RAISE NOTICE 'No account for mark+casey@dett.io yet. Sign in once at /lo/start with it, then run this again to link Casey.';
  ELSIF EXISTS (SELECT 1 FROM public.lo_profiles WHERE owner_user_id = casey_user AND id <> casey_id) THEN
    RAISE NOTICE 'mark+casey@dett.io already owns another page, so Casey was not linked.';
  ELSE
    UPDATE public.lo_profiles SET owner_user_id = casey_user WHERE id = casey_id;
    RAISE NOTICE 'casey-rivera is now signed in with mark+casey@dett.io.';
  END IF;

  -- 2. Remove earlier demo flyers and their views.
  DELETE FROM public.lo_page_events
  WHERE property_page_id IN (
    SELECT id FROM public.lo_property_pages
    WHERE profile_id = casey_id AND flyer->>'mlsNumber' LIKE 'DEMO-%'
  );
  DELETE FROM public.lo_property_pages
  WHERE profile_id = casey_id AND flyer->>'mlsNumber' LIKE 'DEMO-%';

  FOR rec IN
    SELECT * FROM (VALUES
      -- address, mls, price, tax, hoa, beds, baths, sqft, year, type, days_ago_published, views, qr_share, agent, brokerage, agent_email, license, agent_phone, zip, photo1, photo2, photo3
      ('4812 Demo Ridge Dr, Austin, TX 78745', 'DEMO-A1001', 545000, 10900, 0,   4, 2.5, 2380, 2004, 'Single Family', 6,  212, 0.30, 'Sarah Mitchell', 'Fictional Bluebonnet Realty', 'mark+sarah@dett.io', 'DEMO-TX-0711111', '512-555-0141', '78745', '1568605114967-8130f3a36994', '1600566753190-17f0baa2a6c3', '1484154218962-a197022b5858'),
      ('1207 Sample Creek Ln, Austin, TX 78704', 'DEMO-A1002', 689000, 13800, 0,  3, 2,   1940, 1998, 'Single Family', 14, 341, 0.22, 'Sarah Mitchell', 'Fictional Bluebonnet Realty', 'mark+sarah@dett.io', 'DEMO-TX-0711111', '512-555-0141', '78704', '1570129477492-45c003edd2be', '1600607687939-ce8a6c25118c', '1502672260266-1c1ef2d93688'),
      ('900 Example Oaks Ct, Round Rock, TX 78664', 'DEMO-A1003', 419000, 8800, 45, 3, 2,   1710, 2012, 'Single Family', 25, 128, 0.40, 'Sarah Mitchell', 'Fictional Bluebonnet Realty', 'mark+sarah@dett.io', 'DEMO-TX-0711111', '512-555-0141', '78664', '1564013799919-ab600027ffc6', '1493809842364-78817add7ffb', '1484154218962-a197022b5858'),
      ('33 Placeholder Pl, Austin, TX 78702', 'DEMO-A1004', 512000, 10200, 120, 2, 2,  1260, 2018, 'Townhouse', 62, 97, 0.15, 'Sarah Mitchell', 'Fictional Bluebonnet Realty', 'mark+sarah@dett.io', 'DEMO-TX-0711111', '512-555-0141', '78702', '1580587771525-78b9dba3b914', '1502672260266-1c1ef2d93688', '1600566753190-17f0baa2a6c3'),
      ('2250 Demo Summit Way, Denver, CO 80210', 'DEMO-D2001', 775000, 4200, 0,  4, 3,   2650, 1952, 'Single Family', 4,  156, 0.25, 'David Chen', 'Fictional Front Range Realty', 'mark+david@dett.io', 'DEMO-CO-0722222', '303-555-0152', '80210', '1600596542815-ffad4c1539a9', '1600607687939-ce8a6c25118c', '1493809842364-78817add7ffb'),
      ('618 Sample Aspen St, Denver, CO 80211', 'DEMO-D2002', 629000, 3500, 0,   3, 2,   1820, 1925, 'Single Family', 19, 274, 0.35, 'David Chen', 'Fictional Front Range Realty', 'mark+david@dett.io', 'DEMO-CO-0722222', '303-555-0152', '80211', '1512917774080-9991f1c4c750', '1600566753190-17f0baa2a6c3', '1484154218962-a197022b5858'),
      ('75 Example Peak Ave #4, Lakewood, CO 80226', 'DEMO-D2003', 389000, 2100, 310, 2, 2, 1105, 2008, 'Condo', 31, 63, 0.10, 'David Chen', 'Fictional Front Range Realty', 'mark+david@dett.io', 'DEMO-CO-0722222', '303-555-0152', '80226', '1600585154340-be6161a56a0c', '1502672260266-1c1ef2d93688', '1600607687939-ce8a6c25118c'),
      ('1490 Demo Pecan Dr, Pflugerville, TX 78660', 'DEMO-P3001', 459000, 10400, 55, 4, 2.5, 2210, 2016, 'Single Family', 9, 188, 0.28, 'Priya Patel', 'Fictional Lone Star Homes', 'mark+priya@dett.io', 'DEMO-TX-0733333', '512-555-0163', '78660', '1613490493576-7fde63acd811', '1493809842364-78817add7ffb', '1484154218962-a197022b5858'),
      ('5 Sample Hill Cv, Cedar Park, TX 78613', 'DEMO-P3002', 829000, 17100, 85, 5, 3.5, 3420, 2010, 'Single Family', 2, 41, 0.45, 'Priya Patel', 'Fictional Lone Star Homes', 'mark+priya@dett.io', 'DEMO-TX-0733333', '512-555-0163', '78613', '1605276374104-dee2a0ed3cd6', '1600566753190-17f0baa2a6c3', '1600607687939-ce8a6c25118c')
    ) AS t(address, mls, price, tax, hoa, beds, baths, sqft, yr, ptype, days_ago, views, qr_share, agent, brokerage, agent_email, license, agent_phone, zip, p1, p2, p3)
  LOOP
    page_id := uuid_generate_v4();
    INSERT INTO public.lo_property_pages (id, profile_id, published_at, expires_at, flyer)
    VALUES (
      page_id,
      casey_id,
      NOW() - make_interval(days => rec.days_ago),
      NOW() - make_interval(days => rec.days_ago) + INTERVAL '45 days',
      jsonb_build_object(
        'address', rec.address,
        'mlsNumber', rec.mls,
        'listPrice', rec.price,
        'annualPropertyTax', rec.tax,
        'hoaMonthly', CASE WHEN rec.hoa > 0 THEN rec.hoa ELSE NULL END,
        'insuranceAnnual', round(rec.price * 0.0045),
        'downPaymentPercent', 20,
        'bedrooms', rec.beds,
        'bathrooms', rec.baths,
        'squareFootage', rec.sqft,
        'yearBuilt', rec.yr,
        'headline', 'Sample listing for a Dett demo. Not a real home for sale.',
        'photos', jsonb_build_array(
          'https://images.unsplash.com/photo-' || rec.p1 || '?w=1600&q=80',
          'https://images.unsplash.com/photo-' || rec.p2 || '?w=1600&q=80',
          'https://images.unsplash.com/photo-' || rec.p3 || '?w=1600&q=80'
        ),
        'photoSource', 'upload',
        'realtor', jsonb_build_object(
          'name', rec.agent,
          'brokerage', rec.brokerage,
          'phone', rec.agent_phone,
          'email', rec.agent_email,
          'license', rec.license,
          'photoUrl', NULL,
          'bio', 'Fictional listing agent for Dett demos.'
        ),
        'details', jsonb_build_object(
          'propertyType', rec.ptype,
          'stories', CASE WHEN rec.sqft > 2200 THEN 2 ELSE 1 END,
          'garageSpaces', CASE WHEN rec.ptype = 'Condo' THEN 1 ELSE 2 END,
          'pool', FALSE,
          'daysOnMarket', rec.days_ago + 3
        ),
        'market', NULL,
        'printPhotos', jsonb_build_array(),
        'printGallery', FALSE
      )
    );

    -- Views spread from publish until today (or until the flyer ended).
    views := rec.views;
    INSERT INTO public.lo_page_events (profile_id, kind, property_page_id, source, created_at)
    SELECT
      casey_id,
      'flyer_view',
      page_id,
      CASE WHEN random() < rec.qr_share THEN 'qr' ELSE NULL END,
      NOW() - make_interval(days => rec.days_ago)
        + random() * (LEAST(NOW(), NOW() - make_interval(days => rec.days_ago) + INTERVAL '45 days')
                      - (NOW() - make_interval(days => rec.days_ago)))
    FROM generate_series(1, views);
  END LOOP;

  RAISE NOTICE 'Added 9 demo flyers on casey-rivera.';
END $$;

-- Check: listings per demo agent and their views.
SELECT f.flyer->'realtor'->>'email' AS agent_email,
       count(*) AS flyers,
       sum((SELECT count(*) FROM public.lo_page_events e WHERE e.property_page_id = f.id)) AS views
FROM public.lo_property_pages f
JOIN public.lo_profiles p ON p.id = f.profile_id
WHERE p.slug = 'casey-rivera' AND f.flyer->>'mlsNumber' LIKE 'DEMO-%'
GROUP BY 1
ORDER BY 1;
