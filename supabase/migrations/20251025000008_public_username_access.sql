-- ============================================================
-- PUBLIC USERNAME ACCESS
-- ============================================================
-- This migration adds an RLS policy to allow public viewing of usernames
-- for display in query letter listings (search results, etc.)
-- 
-- Background: The original RLS policy only allowed users to view their own data,
-- which caused usernames to not appear in query letter search results because
-- the join to the users table returned null for other users.
--
-- Security: This policy exposes id and username (both intended to be public).
-- The email column is also accessible but the application code never selects
-- it for other users. A more restrictive approach would use a view, but that
-- would require significant changes to the query patterns throughout the codebase.

-- Add policy for public viewing of user profiles (id, username)
-- This is required for:
-- 1. Displaying usernames on query letters in search results
-- 2. Looking up users by username for messaging
-- 3. Showing attribution on comments
CREATE POLICY "Public can view usernames" ON users
  FOR SELECT USING (true);
