-- Admin "Delete LO". Paste after the other lo-*.sql files, then paste
-- lib/supabase/realtor-insights.sql again so the Realtor views skip deleted
-- flyers. Safe to run more than once.
--
-- A delete is soft: no row is removed. lo_admin_delete_profile, in one
-- transaction:
--   * stamps deleted_at / deleted_by on the profile and every one of its flyers,
--   * keeps the original slug, owner, NMLS IDs and email in deleted_snapshot,
--   * unpublishes the page and renames its slug to deleted-<id>, so /lo/<slug>
--     and every flyer link stop working and the slug is free again,
--   * clears owner_user_id (profile and billing) so the sign-in account no
--     longer opens the page. The person can sign in later and start fresh,
--   * clears nmls_verified_id so the NMLS ID can be approved on a new page.
-- Free flyer usage stays keyed by NMLS ID, so a fresh page does not get the
-- two free flyers again. The Stripe subscription is canceled by the admin
-- route before this runs.
-- Only the service role can call it.

ALTER TABLE public.lo_profiles ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE public.lo_profiles ADD COLUMN IF NOT EXISTS deleted_by TEXT;
ALTER TABLE public.lo_profiles ADD COLUMN IF NOT EXISTS deleted_snapshot JSONB;
ALTER TABLE public.lo_property_pages ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP WITH TIME ZONE;

CREATE INDEX IF NOT EXISTS lo_profiles_not_deleted_idx ON lo_profiles (created_at DESC) WHERE deleted_at IS NULL;

-- Returns the slug the page had, or NULL when there is no such live page.
CREATE OR REPLACE FUNCTION lo_admin_delete_profile(target_id UUID, admin_email TEXT)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  target lo_profiles%ROWTYPE;
  stamp TIMESTAMP WITH TIME ZONE := NOW();
BEGIN
  SELECT * INTO target FROM lo_profiles WHERE id = target_id AND deleted_at IS NULL FOR UPDATE;
  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  UPDATE lo_profiles
  SET deleted_at = stamp,
      deleted_by = left(admin_email, 254),
      deleted_snapshot = jsonb_build_object(
        'slug', target.slug,
        'owner_user_id', target.owner_user_id,
        'email', target.email,
        'individual_nmls_id', target.individual_nmls_id,
        'nmls_verified_id', target.nmls_verified_id,
        'published', target.published
      ),
      slug = 'deleted-' || replace(target.id::text, '-', ''),
      published = FALSE,
      owner_user_id = NULL,
      nmls_verified_id = NULL,
      nmls_verified_at = NULL,
      nmls_manually_verified = FALSE,
      updated_at = stamp
  WHERE id = target_id;

  UPDATE lo_property_pages SET deleted_at = stamp WHERE profile_id = target_id AND deleted_at IS NULL;
  UPDATE lo_billing SET owner_user_id = NULL, updated_at = stamp WHERE profile_id = target_id;

  RETURN target.slug;
END;
$$;

REVOKE ALL ON FUNCTION lo_admin_delete_profile(UUID, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION lo_admin_delete_profile(UUID, TEXT) TO service_role;
