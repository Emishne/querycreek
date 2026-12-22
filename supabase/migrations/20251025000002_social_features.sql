-- ============================================================
-- SOCIAL FEATURES: Agent Follows, Query Likes, Comment Likes
-- ============================================================

-- ============================================================
-- AGENT FOLLOWS TABLE (Watchlist)
-- ============================================================

-- Data model: Row exists = user follows agent, row deleted = not following
-- The follow_type column allows for future expansion (e.g., 'track', 'notify', 'mute')
-- but 'none' is NOT a valid value - use DELETE instead of setting to 'none'
CREATE TABLE IF NOT EXISTS agent_follows (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  agent_name TEXT NOT NULL,
  follow_type TEXT NOT NULL DEFAULT 'track' CHECK (follow_type IN ('track')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, agent_name)
);

-- NOTE: To unfollow an agent, DELETE the row rather than setting follow_type to something else.
-- This keeps the data model clean: row exists = following, no row = not following.

-- Indexes
CREATE INDEX IF NOT EXISTS idx_agent_follows_user_id ON agent_follows(user_id);
CREATE INDEX IF NOT EXISTS idx_agent_follows_agent_name ON agent_follows(agent_name);

-- Enable RLS
ALTER TABLE agent_follows ENABLE ROW LEVEL SECURITY;

-- RLS Policies
DROP POLICY IF EXISTS "Users can view their own follows" ON agent_follows;
DROP POLICY IF EXISTS "Users can insert their own follows" ON agent_follows;
DROP POLICY IF EXISTS "Users can update their own follows" ON agent_follows;
DROP POLICY IF EXISTS "Users can delete their own follows" ON agent_follows;

CREATE POLICY "Users can view their own follows" ON agent_follows
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own follows" ON agent_follows
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own follows" ON agent_follows
  FOR UPDATE USING (auth.uid() = user_id);

-- DELETE policy: Users can unfollow agents by deleting the row
CREATE POLICY "Users can delete their own follows" ON agent_follows
  FOR DELETE USING (auth.uid() = user_id);

-- ============================================================
-- QUERY LIKES TABLE
-- ============================================================

CREATE TABLE IF NOT EXISTS query_likes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  query_id UUID NOT NULL REFERENCES query_letters(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, query_id)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_query_likes_user_id ON query_likes(user_id);
CREATE INDEX IF NOT EXISTS idx_query_likes_query_id ON query_likes(query_id);
CREATE INDEX IF NOT EXISTS idx_query_likes_created_at ON query_likes(created_at);

-- Enable RLS
ALTER TABLE query_likes ENABLE ROW LEVEL SECURITY;

-- RLS Policies
DROP POLICY IF EXISTS "Users can view all likes" ON query_likes;
DROP POLICY IF EXISTS "Users can like queries" ON query_likes;
DROP POLICY IF EXISTS "Users can unlike their own likes" ON query_likes;

CREATE POLICY "Users can view all likes" ON query_likes
  FOR SELECT USING (true);

CREATE POLICY "Users can like queries" ON query_likes
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can unlike their own likes" ON query_likes
  FOR DELETE USING (auth.uid() = user_id);

-- ============================================================
-- COMMENT LIKES TABLE
-- ============================================================

CREATE TABLE IF NOT EXISTS comment_likes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  comment_id UUID NOT NULL REFERENCES query_comments(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, comment_id)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_comment_likes_user_id ON comment_likes(user_id);
CREATE INDEX IF NOT EXISTS idx_comment_likes_comment_id ON comment_likes(comment_id);
CREATE INDEX IF NOT EXISTS idx_comment_likes_created_at ON comment_likes(created_at);

-- Enable RLS
ALTER TABLE comment_likes ENABLE ROW LEVEL SECURITY;

-- RLS Policies
DROP POLICY IF EXISTS "Users can view all comment likes" ON comment_likes;
DROP POLICY IF EXISTS "Users can like comments" ON comment_likes;
DROP POLICY IF EXISTS "Users can unlike their own comments" ON comment_likes;

CREATE POLICY "Users can view all comment likes" ON comment_likes
  FOR SELECT USING (true);

CREATE POLICY "Users can like comments" ON comment_likes
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can unlike their own comments" ON comment_likes
  FOR DELETE USING (auth.uid() = user_id);

-- ============================================================
-- HELPER FUNCTIONS
-- ============================================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for agent_follows updated_at
DROP TRIGGER IF EXISTS update_agent_follows_updated_at ON agent_follows;
CREATE TRIGGER update_agent_follows_updated_at 
  BEFORE UPDATE ON agent_follows 
  FOR EACH ROW 
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================================
-- QUERY LIKE FUNCTIONS
-- ============================================================

-- Function to get like count for a query
-- No SECURITY DEFINER needed - query_likes has public SELECT policy
CREATE OR REPLACE FUNCTION get_query_like_count(query_uuid UUID)
RETURNS INTEGER
LANGUAGE plpgsql
STABLE
AS $$
BEGIN
  RETURN (
    SELECT COUNT(*)
    FROM query_likes
    WHERE query_id = query_uuid
  );
END;
$$;

-- SECURE version: Check if CURRENT user liked a query
-- Uses auth.uid() internally - prevents checking other users' likes
-- Requires authentication. Returns FALSE if not authenticated.
CREATE OR REPLACE FUNCTION current_user_liked_query(query_uuid UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
AS $$
BEGIN
  -- Return false if not authenticated
  IF auth.uid() IS NULL THEN
    RETURN FALSE;
  END IF;
  
  RETURN EXISTS (
    SELECT 1
    FROM query_likes
    WHERE query_id = query_uuid AND user_id = auth.uid()
  );
END;
$$;

-- DEPRECATED: Legacy function for backward compatibility
-- Security note: Allows checking any user's likes - use current_user_liked_query() instead
-- Will be removed in future version
CREATE OR REPLACE FUNCTION user_liked_query(query_uuid UUID, user_uuid UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1
    FROM query_likes
    WHERE query_id = query_uuid AND user_id = user_uuid
  );
END;
$$;

-- ============================================================
-- COMMENT LIKE FUNCTIONS
-- ============================================================

-- Function to get comment like count
-- No SECURITY DEFINER needed - comment_likes has public SELECT policy
CREATE OR REPLACE FUNCTION get_comment_like_count(comment_uuid UUID)
RETURNS INTEGER
LANGUAGE plpgsql
STABLE
AS $$
BEGIN
  RETURN (
    SELECT COUNT(*)
    FROM comment_likes
    WHERE comment_id = comment_uuid
  );
END;
$$;

-- SECURE version: Check if CURRENT user liked a comment
-- Uses auth.uid() internally - prevents checking other users' likes
-- Requires authentication. Returns FALSE if not authenticated.
CREATE OR REPLACE FUNCTION current_user_liked_comment(comment_uuid UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
AS $$
BEGIN
  -- Return false if not authenticated
  IF auth.uid() IS NULL THEN
    RETURN FALSE;
  END IF;
  
  RETURN EXISTS (
    SELECT 1
    FROM comment_likes
    WHERE comment_id = comment_uuid AND user_id = auth.uid()
  );
END;
$$;

-- DEPRECATED: Legacy function for backward compatibility
-- Security note: Allows checking any user's likes - use current_user_liked_comment() instead
-- Will be removed in future version
CREATE OR REPLACE FUNCTION user_liked_comment(comment_uuid UUID, user_uuid UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1
    FROM comment_likes
    WHERE comment_id = comment_uuid AND user_id = user_uuid
  );
END;
$$;
