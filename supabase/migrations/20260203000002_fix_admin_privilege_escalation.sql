-- ============================================================
-- FIX: is_admin privilege escalation vulnerability
-- Issue: INSERT policy only checked auth.uid() = id, allowing
--        potential injection of is_admin = TRUE during signup
-- ============================================================

-- ============================================================
-- FIX INSERT POLICY: Prevent is_admin injection during signup
-- ============================================================

-- Drop the existing INSERT policy
DROP POLICY IF EXISTS "Users can insert own data" ON users;

-- Recreate INSERT policy with is_admin check
-- Users can only insert their own data AND is_admin must be FALSE/NULL
CREATE POLICY "Users can insert own data" ON users
  FOR INSERT WITH CHECK (
    auth.uid() = id 
    AND (is_admin IS NULL OR is_admin = FALSE)
  );

-- ============================================================
-- FIX UPDATE POLICY: Prevent self-promotion to admin
-- ============================================================

-- Drop the existing UPDATE policy
DROP POLICY IF EXISTS "Users can update own data" ON users;

-- Recreate UPDATE policy to prevent self-promotion
-- Users can update their own data, but cannot modify is_admin
-- Note: We use a subquery instead of OLD.is_admin because OLD is not available 
-- in WITH CHECK clauses (only in USING clauses). The subquery adds minimal 
-- overhead as it's a simple PK lookup on an already-accessed row.
CREATE POLICY "Users can update own data" ON users
  FOR UPDATE USING (auth.uid() = id)
  WITH CHECK (
    auth.uid() = id 
    AND is_admin = (SELECT is_admin FROM users WHERE id = auth.uid())
  );

-- ============================================================
-- DEFENSE IN DEPTH NOTES
-- ============================================================
-- 
-- These RLS policy changes provide defense-in-depth alongside
-- the existing REVOKE statements in 20260128000001_add_admin_role.sql:
--
--   REVOKE INSERT (is_admin) ON users FROM anon;
--   REVOKE INSERT (is_admin) ON users FROM authenticated;
--   REVOKE UPDATE (is_admin) ON users FROM anon;
--   REVOKE UPDATE (is_admin) ON users FROM authenticated;
--
-- With both protections in place:
-- 1. Column-level REVOKE prevents anon/authenticated from setting is_admin
-- 2. RLS policies explicitly check is_admin values as additional safety
-- 3. Only service_role can modify is_admin (via Supabase dashboard/admin API)
--
-- ============================================================
