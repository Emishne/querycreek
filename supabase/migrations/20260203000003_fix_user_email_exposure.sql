-- ============================================================
-- FIX: user emails were readable by everyone
-- ============================================================
-- The "Public can view usernames" policy uses USING (true), so every row of
-- users is visible. RLS limits rows, not columns, so email was visible too.
--
-- The policy stays, because public pages join to users for usernames.
-- Column privileges now limit which columns can be read.
--
-- This must cover authenticated as well as anon: SELECT policies are ORed
-- together, so any signed-up user could otherwise read every email.
-- A user's own email comes from Supabase Auth instead.
--
-- New columns are not readable by either role unless granted here.

REVOKE SELECT ON TABLE public.users FROM PUBLIC, anon, authenticated;

GRANT SELECT (id, user_id, username, created_at)
  ON TABLE public.users TO anon;

-- is_admin is needed by the admin checks and RLS policies that read it as the caller.
GRANT SELECT (id, user_id, username, created_at, is_admin)
  ON TABLE public.users TO authenticated;
