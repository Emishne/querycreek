-- Migration: Add secure function for users to delete their own account
-- This uses SECURITY DEFINER to allow users to delete from auth.users
-- while ensuring they can only delete their own account via auth.uid()

-- Create the delete_own_account function
CREATE OR REPLACE FUNCTION delete_own_account()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  current_user_id uuid;
BEGIN
  -- Get the current user's ID
  current_user_id := auth.uid();
  
  -- Ensure user is authenticated
  IF current_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;
  
  -- Delete from auth.users (cascades to public.users via ON DELETE CASCADE)
  -- The public.users table has: REFERENCES auth.users(id) ON DELETE CASCADE
  DELETE FROM auth.users WHERE id = current_user_id;
END;
$$;

-- Revoke execute from public and grant only to authenticated users
REVOKE ALL ON FUNCTION delete_own_account() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION delete_own_account() TO authenticated;

-- Add comment for documentation
COMMENT ON FUNCTION delete_own_account() IS 'Allows authenticated users to permanently delete their own account. Uses SECURITY DEFINER to safely access auth.users while ensuring users can only delete themselves via auth.uid().';
