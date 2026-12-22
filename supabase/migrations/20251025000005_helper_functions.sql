-- ============================================================
-- HELPER FUNCTIONS: User Profile Creation & Utilities
-- ============================================================

-- ============================================================
-- USERNAME AVAILABILITY CHECK (Safe for public use)
-- ============================================================

-- Function to check username availability without exposing user data
-- Returns a JSON object with status and message for better error handling:
-- { "available": true/false, "error": null or error_type, "message": string }
-- Uses SECURITY DEFINER to bypass RLS and check users table directly
CREATE OR REPLACE FUNCTION public.check_username_available(check_username TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  username_length INTEGER;
BEGIN
  -- Handle NULL input
  IF check_username IS NULL THEN
    RETURN jsonb_build_object(
      'available', false,
      'error', 'empty',
      'message', 'Username is required'
    );
  END IF;

  username_length := length(check_username);
  
  -- Check minimum length first (5 characters)
  IF username_length < 5 THEN
    RETURN jsonb_build_object(
      'available', false,
      'error', 'too_short',
      'message', 'Username must be at least 5 characters'
    );
  END IF;
  
  -- Check maximum length (32 characters)
  IF username_length > 32 THEN
    RETURN jsonb_build_object(
      'available', false,
      'error', 'too_long',
      'message', 'Username must be at most 32 characters'
    );
  END IF;
  
  -- Check format (alphanumeric + underscore only)
  IF check_username !~ '^[a-zA-Z0-9_]+$' THEN
    RETURN jsonb_build_object(
      'available', false,
      'error', 'invalid_chars',
      'message', 'Username can only contain letters, numbers, and underscores'
    );
  END IF;
  
  -- Check if username already exists
  IF EXISTS (SELECT 1 FROM public.users WHERE username = check_username) THEN
    RETURN jsonb_build_object(
      'available', false,
      'error', 'taken',
      'message', 'Username is already taken'
    );
  END IF;
  
  -- Username is valid and available
  RETURN jsonb_build_object(
    'available', true,
    'error', NULL,
    'message', 'Username is available'
  );
END;
$$;

-- Grant execute to both anon and authenticated (needed for signup form validation)
GRANT EXECUTE ON FUNCTION public.check_username_available(TEXT) TO anon, authenticated;

-- ============================================================
-- USER PROFILE CREATION (Secure - validates caller identity)
-- ============================================================

-- SECURE version: Create/update profile for CURRENT user
-- SECURITY: Only allows users to create/update their OWN profile
-- Uses auth.uid() internally - no user_id parameter needed
-- Requires authentication. Will raise exception if not authenticated.
CREATE OR REPLACE FUNCTION public.create_current_user_profile(
  user_username TEXT
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  caller_id UUID;
BEGIN
  -- Validate username is not NULL
  IF user_username IS NULL THEN
    RAISE EXCEPTION 'Username is required';
  END IF;

  -- Get the authenticated user's ID
  caller_id := auth.uid();
  
  -- Ensure caller is authenticated
  IF caller_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  -- Validate username format using positive match
  IF user_username ~ '^[a-zA-Z0-9_]{5,32}$' THEN
    -- Valid format, proceed
    NULL;
  ELSE
    RAISE EXCEPTION 'Invalid username format: must be 5-32 alphanumeric characters or underscores';
  END IF;
  
  -- Check username availability (excluding current user's own username)
  IF EXISTS (SELECT 1 FROM public.users WHERE username = user_username AND id != caller_id) THEN
    RAISE EXCEPTION 'Username already taken';
  END IF;

  -- Insert or update the user's own profile only
  INSERT INTO public.users (id, username)
  VALUES (caller_id, user_username)
  ON CONFLICT (id) DO UPDATE SET
    username = EXCLUDED.username;
END;
$$;

-- DEPRECATED: Legacy function for backward compatibility
-- Security note: Accepts user_id parameter but VALIDATES it matches auth.uid()
-- This prevents users from creating/modifying other users' profiles
-- Use create_current_user_profile() instead for new code
-- Will be removed in future version
CREATE OR REPLACE FUNCTION public.create_user_profile(
  user_id UUID,
  user_username TEXT
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  caller_id UUID;
BEGIN
  -- Validate username is not NULL
  IF user_username IS NULL THEN
    RAISE EXCEPTION 'Username is required';
  END IF;

  -- Get the authenticated user's ID
  caller_id := auth.uid();
  
  -- Ensure caller is authenticated
  IF caller_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;
  
  -- SECURITY: Validate that user_id matches the authenticated user
  -- This prevents users from creating/modifying other users' profiles
  IF user_id != caller_id THEN
    RAISE EXCEPTION 'Not authorized: cannot modify other users profiles';
  END IF;

  -- Validate username format using positive match
  IF user_username ~ '^[a-zA-Z0-9_]{5,32}$' THEN
    -- Valid format, proceed
    NULL;
  ELSE
    RAISE EXCEPTION 'Invalid username format: must be 5-32 alphanumeric characters or underscores';
  END IF;
  
  -- Check username availability (excluding current user's own username)
  IF EXISTS (SELECT 1 FROM public.users WHERE username = user_username AND id != caller_id) THEN
    RAISE EXCEPTION 'Username already taken';
  END IF;

  -- Insert or update the user's own profile only
  INSERT INTO public.users (id, username)
  VALUES (caller_id, user_username)
  ON CONFLICT (id) DO UPDATE SET
    username = EXCLUDED.username;
END;
$$;

-- Grant execute permissions to authenticated users only
GRANT EXECUTE ON FUNCTION public.create_current_user_profile(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_user_profile(UUID, TEXT) TO authenticated;

-- ============================================================
-- GET USER BY USERNAME (For authenticated users - messaging)
-- ============================================================

-- Function to get minimal user info by username (for messaging recipient lookup)
-- SECURITY: Requires authentication to prevent enumeration attacks
-- Returns only user_id and username - no sensitive data (email, etc.)
-- Note: Returns 'user_id' column which callers may map to 'id' for consistency
CREATE OR REPLACE FUNCTION public.get_user_by_username(lookup_username TEXT)
RETURNS TABLE(user_id UUID, username VARCHAR(32))
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Ensure caller is authenticated
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  RETURN QUERY
  SELECT u.id, u.username
  FROM public.users u
  WHERE u.username = lookup_username;
END;
$$;

-- Grant to authenticated users only (for finding message recipients)
GRANT EXECUTE ON FUNCTION public.get_user_by_username(TEXT) TO authenticated;

-- ============================================================
-- AUTO USER PROFILE CREATION ON EMAIL CONFIRMATION
-- ============================================================

-- Helper function to generate a valid, unique username from auth user data
-- Extracts from metadata, sanitizes, ensures length constraints, and handles collisions
-- Returns a username that is guaranteed to be unique and valid
CREATE OR REPLACE FUNCTION generate_unique_username(
  user_id UUID,
  raw_meta_data JSONB
)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  base_username TEXT;
  final_username TEXT;
  suffix_length INTEGER;
BEGIN
  -- Extract username from user metadata (set during signup)
  -- Fall back to user_[id_prefix] if no username in metadata
  base_username := COALESCE(
    raw_meta_data->>'username',
    'user_' || substr(user_id::text, 1, 8)
  );
  
  -- Validate and sanitize: lowercase, remove invalid characters
  final_username := lower(regexp_replace(base_username, '[^a-zA-Z0-9_]', '', 'g'));
  
  -- Ensure minimum length (5 characters)
  IF length(final_username) < 5 THEN
    -- Pad with ID characters to reach minimum length
    suffix_length := 5 - length(final_username);
    IF suffix_length > 8 THEN suffix_length := 8; END IF;
    final_username := final_username || '_' || substr(user_id::text, 1, suffix_length);
  END IF;
  
  -- Truncate if too long (max 32 characters)
  IF length(final_username) > 32 THEN
    final_username := substr(final_username, 1, 32);
  END IF;
  
  -- Handle username uniqueness - if taken, append random suffix
  -- Keep trying until we find a unique username
  WHILE EXISTS (SELECT 1 FROM public.users WHERE username = final_username) LOOP
    -- Truncate to 24 chars and add 7-char random suffix
    final_username := substr(final_username, 1, 24) || '_' || substr(md5(random()::text), 1, 7);
  END LOOP;
  
  RETURN final_username;
END;
$$;

-- This trigger automatically creates a user profile in public.users
-- when a user confirms their email (email_confirmed_at changes from NULL to a value)
-- or when a user signs up via OAuth (where email is already confirmed)
-- SECURITY DEFINER is required because this runs at DB level, not user session level
-- 
-- Note: The users table has both 'id' (PK) and 'user_id' columns.
-- 'user_id' has DEFAULT auth.uid(), but since this trigger runs at DB level
-- (not in a user session), auth.uid() returns NULL. We must explicitly set user_id = id.
CREATE OR REPLACE FUNCTION handle_auth_user_confirmed()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_username TEXT;
BEGIN
  -- Handle INSERT (OAuth signup - user is already confirmed)
  IF TG_OP = 'INSERT' THEN
    -- Only create profile if email is confirmed (OAuth users)
    IF NEW.email_confirmed_at IS NOT NULL THEN
      -- Skip if user profile already exists
      IF NOT EXISTS (SELECT 1 FROM public.users WHERE id = NEW.id) THEN
        -- Generate a valid, unique username
        new_username := generate_unique_username(NEW.id, NEW.raw_user_meta_data);
        
        -- Insert user profile
        -- Note: user_id must be explicitly set because auth.uid() is NULL in trigger context
        INSERT INTO public.users (id, user_id, username, email)
        VALUES (NEW.id, NEW.id, new_username, NEW.email);
      END IF;
    END IF;
    
    RETURN NEW;
  END IF;
  
  -- Handle UPDATE (email confirmation after email/password signup)
  IF TG_OP = 'UPDATE' THEN
    -- Only run when email is first confirmed
    IF NEW.email_confirmed_at IS NOT NULL AND OLD.email_confirmed_at IS NULL THEN
      -- Skip if user profile already exists
      IF NOT EXISTS (SELECT 1 FROM public.users WHERE id = NEW.id) THEN
        -- Generate a valid, unique username
        new_username := generate_unique_username(NEW.id, NEW.raw_user_meta_data);
        
        -- Insert user profile
        -- Note: user_id must be explicitly set because auth.uid() is NULL in trigger context
        INSERT INTO public.users (id, user_id, username, email)
        VALUES (NEW.id, NEW.id, new_username, NEW.email);
      END IF;
    END IF;
    
    RETURN NEW;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Drop existing triggers if they exist
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP TRIGGER IF EXISTS on_auth_user_confirmed ON auth.users;

-- Create trigger for INSERT (OAuth signups where email is already confirmed)
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION handle_auth_user_confirmed();

-- Create trigger for UPDATE (email confirmation after email/password signup)
CREATE TRIGGER on_auth_user_confirmed
  AFTER UPDATE ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION handle_auth_user_confirmed();
