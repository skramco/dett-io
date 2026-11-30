-- Loan officer photo and company logo storage.
-- Run in the Supabase SQL editor. Safe to re-run.
--
-- Adds lo_profiles.title and lo_profiles.logo_url, creates the public
-- lo-assets bucket, and allows public read. There is no insert, update, or
-- delete policy for anon or authenticated. Writes happen only in
-- /api/lo/assets, which checks the signed-in user owns the profile and then
-- uses the service role.

ALTER TABLE public.lo_profiles
  ADD COLUMN IF NOT EXISTS title TEXT NOT NULL DEFAULT 'Loan Officer';
ALTER TABLE public.lo_profiles
  ADD COLUMN IF NOT EXISTS logo_url TEXT;
ALTER TABLE public.lo_profiles DROP CONSTRAINT IF EXISTS lo_profiles_title_length;
ALTER TABLE public.lo_profiles
  ADD CONSTRAINT lo_profiles_title_length CHECK (char_length(title) BETWEEN 1 AND 60);

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'lo-assets',
  'lo-assets',
  TRUE,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE
SET public = EXCLUDED.public,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Public read lo assets" ON storage.objects;
CREATE POLICY "Public read lo assets"
  ON storage.objects
  FOR SELECT
  TO public
  USING (bucket_id = 'lo-assets');

-- Do not add write policies for these roles. Service role bypasses RLS.
DROP POLICY IF EXISTS "Anon insert lo assets" ON storage.objects;
DROP POLICY IF EXISTS "Anon update lo assets" ON storage.objects;
DROP POLICY IF EXISTS "Anon delete lo assets" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated insert lo assets" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated update lo assets" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated delete lo assets" ON storage.objects;
