-- ============================================================
-- FIX: Contact Messages Admin-Only RLS Policies
-- ============================================================
-- This migration ensures admin-only policies exist for contact_messages.
-- Note: These policies were already created in 20260128000001_add_admin_role.sql
-- This migration is a no-op safety check to ensure policies exist.

-- Drop any old permissive policy if it still exists
DROP POLICY IF EXISTS "Authenticated users can read contact messages" ON contact_messages;

-- Drop and recreate to ensure consistent naming and logic
DROP POLICY IF EXISTS "Admins can read contact messages" ON contact_messages;
DROP POLICY IF EXISTS "Only admins can read contact messages" ON contact_messages;

CREATE POLICY "Only admins can read contact messages" ON contact_messages
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM users 
      WHERE users.id = auth.uid() 
      AND users.is_admin = true
    )
  );

DROP POLICY IF EXISTS "Admins can update contact messages" ON contact_messages;
DROP POLICY IF EXISTS "Only admins can update contact messages" ON contact_messages;

CREATE POLICY "Only admins can update contact messages" ON contact_messages
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM users 
      WHERE users.id = auth.uid() 
      AND users.is_admin = true
    )
  );

DROP POLICY IF EXISTS "Admins can delete contact messages" ON contact_messages;
DROP POLICY IF EXISTS "Only admins can delete contact messages" ON contact_messages;

CREATE POLICY "Only admins can delete contact messages" ON contact_messages
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM users 
      WHERE users.id = auth.uid() 
      AND users.is_admin = true
    )
  );

-- Add comment documenting security model
COMMENT ON TABLE contact_messages IS 'Stores contact form submissions. Anyone can INSERT (public form), only admins can SELECT/UPDATE/DELETE.';
