-- ============================================================
-- ADD ADMIN ROLE: Add is_admin column to users table
-- ============================================================

-- Add is_admin column to users table
ALTER TABLE users ADD COLUMN IF NOT EXISTS is_admin BOOLEAN DEFAULT FALSE;

-- SECURITY: Prevent users from setting/modifying is_admin
-- Only service_role (server-side/Supabase dashboard) can modify is_admin
REVOKE UPDATE (is_admin) ON users FROM anon;
REVOKE UPDATE (is_admin) ON users FROM authenticated;
REVOKE INSERT (is_admin) ON users FROM anon;
REVOKE INSERT (is_admin) ON users FROM authenticated;

-- Create index for admin lookups
CREATE INDEX IF NOT EXISTS idx_users_is_admin ON users(is_admin) WHERE is_admin = TRUE;

-- ============================================================
-- RLS POLICIES: Admin-only access for contact_messages
-- ============================================================

-- Drop existing policies that allow any authenticated user to read
DROP POLICY IF EXISTS "Authenticated users can read contact messages" ON contact_messages;

-- Only admins can read contact messages
CREATE POLICY "Admins can read contact messages" ON contact_messages
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM users 
      WHERE users.id = auth.uid() 
      AND users.is_admin = TRUE
    )
  );

-- Only admins can update contact messages (mark as read, add notes)
DROP POLICY IF EXISTS "Admins can update contact messages" ON contact_messages;
CREATE POLICY "Admins can update contact messages" ON contact_messages
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM users 
      WHERE users.id = auth.uid() 
      AND users.is_admin = TRUE
    )
  );

-- Only admins can delete contact messages
DROP POLICY IF EXISTS "Admins can delete contact messages" ON contact_messages;
CREATE POLICY "Admins can delete contact messages" ON contact_messages
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM users 
      WHERE users.id = auth.uid() 
      AND users.is_admin = TRUE
    )
  );

-- ============================================================
-- COMMENTS
-- ============================================================

COMMENT ON COLUMN users.is_admin IS 'Indicates if user has admin privileges';

-- ============================================================
-- INITIAL ADMIN SETUP (MANUAL)
-- ============================================================
-- After applying this migration, you MUST designate at least one user as admin,
-- otherwise admin pages will be inaccessible to everyone.
--
-- Run this in Supabase SQL Editor (replace with actual admin email):
--
--   UPDATE users SET is_admin = TRUE WHERE email = 'admin@example.com';
--
-- Note: Only service_role can modify is_admin (REVOKE prevents client-side changes)
