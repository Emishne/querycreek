-- ============================================================
-- GET USERNAME BY ID (For messaging - bypasses RLS)
-- ============================================================

-- Function to get username by user ID
-- Used for displaying conversation participants in messaging
-- Returns only the username (no sensitive data like email)
-- Uses SECURITY DEFINER to bypass RLS on users table
--
-- SECURITY NOTE: This function only returns the username, which is
-- intentionally public for the messaging feature. Users need to see
-- who they are conversing with. This is consistent with the existing
-- get_user_by_username function which also returns usernames.
CREATE OR REPLACE FUNCTION public.get_username_by_id(user_id UUID)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  result_username TEXT;
BEGIN
  -- Ensure caller is authenticated (prevents anonymous enumeration)
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  -- Look up username
  SELECT username INTO result_username
  FROM public.users
  WHERE id = user_id;

  -- Return username or NULL if not found
  RETURN result_username;
END;
$$;

-- Grant to authenticated users only
GRANT EXECUTE ON FUNCTION public.get_username_by_id(UUID) TO authenticated;

-- ============================================================
-- GET USERNAMES BY IDS (Batch version for efficiency)
-- ============================================================

-- Function to get usernames for multiple user IDs in a single call
-- More efficient than multiple single calls when fetching many messages
-- Returns a table of (user_id, username) pairs
CREATE OR REPLACE FUNCTION public.get_usernames_by_ids(user_ids UUID[])
RETURNS TABLE(user_id UUID, username VARCHAR(32))
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Ensure caller is authenticated (prevents anonymous enumeration)
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  RETURN QUERY
  SELECT u.id, u.username
  FROM public.users u
  WHERE u.id = ANY(user_ids);
END;
$$;

-- Grant to authenticated users only
GRANT EXECUTE ON FUNCTION public.get_usernames_by_ids(UUID[]) TO authenticated;
