-- ============================================================
-- CORE SCHEMA: Users, Query Letters, Query Comments, Agents
-- ============================================================

-- Create users table
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  user_id UUID NOT NULL DEFAULT auth.uid(),
  username VARCHAR(32) UNIQUE NOT NULL,
  email VARCHAR(255),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create query_letters table
CREATE TABLE IF NOT EXISTS query_letters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  agent_name VARCHAR(255) NOT NULL,
  agency VARCHAR(255),
  genre VARCHAR(100) NOT NULL,
  age_category VARCHAR(50),
  date_queried DATE NOT NULL DEFAULT CURRENT_DATE,
  date_responded DATE,
  response_type VARCHAR(50) NOT NULL,
  agent_feedback TEXT,
  query_letter_text TEXT NOT NULL,
  submit_anonymously BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create query_comments table
CREATE TABLE IF NOT EXISTS query_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  query_id UUID NOT NULL REFERENCES query_letters(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  comment_text TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create agents table for curated agent data
CREATE TABLE IF NOT EXISTS agents (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  agency VARCHAR(255) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================================
-- ENABLE ROW LEVEL SECURITY
-- ============================================================

ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE query_letters ENABLE ROW LEVEL SECURITY;
ALTER TABLE query_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE agents ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- RLS POLICIES: Users Table
-- ============================================================

DROP POLICY IF EXISTS "Public username check" ON users;
DROP POLICY IF EXISTS "Users can view own data" ON users;
DROP POLICY IF EXISTS "Users can insert own data" ON users;
DROP POLICY IF EXISTS "Users can update own data" ON users;
DROP POLICY IF EXISTS "Users can delete own data" ON users;

-- Users can view their own full data OR public can see only usernames
-- Note: For username availability checks, use a SECURITY DEFINER function instead
CREATE POLICY "Users can view own data" ON users
  FOR SELECT USING (auth.uid() = id);

-- Users can only insert their own data (by id)
CREATE POLICY "Users can insert own data" ON users
  FOR INSERT WITH CHECK (auth.uid() = id);

-- Users can only update their own data (by id)
CREATE POLICY "Users can update own data" ON users
  FOR UPDATE USING (auth.uid() = id);

-- Users can only delete their own data (by id)
CREATE POLICY "Users can delete own data" ON users
  FOR DELETE USING (auth.uid() = id);

-- ============================================================
-- RLS POLICIES: Query Letters Table
-- ============================================================

DROP POLICY IF EXISTS "Public can view query letters" ON query_letters;
DROP POLICY IF EXISTS "Users can insert own query letters" ON query_letters;
DROP POLICY IF EXISTS "Users can update own query letters" ON query_letters;
DROP POLICY IF EXISTS "Users can delete own query letters" ON query_letters;

-- Public can view all query letters (for search functionality)
CREATE POLICY "Public can view query letters" ON query_letters
  FOR SELECT USING (true);

-- Users can only insert their own query letters
CREATE POLICY "Users can insert own query letters" ON query_letters
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Users can only update their own query letters
CREATE POLICY "Users can update own query letters" ON query_letters
  FOR UPDATE USING (auth.uid() = user_id);

-- Users can only delete their own query letters
CREATE POLICY "Users can delete own query letters" ON query_letters
  FOR DELETE USING (auth.uid() = user_id);

-- ============================================================
-- RLS POLICIES: Query Comments Table
-- ============================================================

DROP POLICY IF EXISTS "Public can view comments" ON query_comments;
DROP POLICY IF EXISTS "Users can insert own comments" ON query_comments;
DROP POLICY IF EXISTS "Users can update own comments" ON query_comments;
DROP POLICY IF EXISTS "Users can delete own comments" ON query_comments;

-- Public can view all comments
CREATE POLICY "Public can view comments" ON query_comments
  FOR SELECT USING (true);

-- Users can only insert their own comments
CREATE POLICY "Users can insert own comments" ON query_comments
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Users can only update their own comments
CREATE POLICY "Users can update own comments" ON query_comments
  FOR UPDATE USING (auth.uid() = user_id);

-- Users can only delete their own comments
CREATE POLICY "Users can delete own comments" ON query_comments
  FOR DELETE USING (auth.uid() = user_id);

-- ============================================================
-- RLS POLICIES: Agents Table
-- ============================================================

DROP POLICY IF EXISTS "Agents are viewable by everyone" ON agents;
DROP POLICY IF EXISTS "Agents can be inserted by authenticated users" ON agents;
DROP POLICY IF EXISTS "Agents can be updated by authenticated users" ON agents;
DROP POLICY IF EXISTS "Agents can be deleted by authenticated users" ON agents;

-- Agents are public reference data - anyone can view
CREATE POLICY "Agents are viewable by everyone" ON agents 
  FOR SELECT USING (true);

-- NOTE: Agent INSERT/UPDATE/DELETE removed for security
-- Agents should be managed through admin functions or direct DB access
-- If you need user-submitted agents, create a separate "agent_suggestions" table

-- ============================================================
-- INDEXES
-- ============================================================

CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
CREATE INDEX IF NOT EXISTS idx_query_letters_user_id ON query_letters(user_id);
CREATE INDEX IF NOT EXISTS idx_query_letters_agent_name ON query_letters(agent_name);
CREATE INDEX IF NOT EXISTS idx_query_letters_response_type ON query_letters(response_type);
CREATE INDEX IF NOT EXISTS idx_query_letters_date_queried ON query_letters(date_queried);
CREATE INDEX IF NOT EXISTS idx_query_letters_age_category ON query_letters(age_category);
CREATE INDEX IF NOT EXISTS idx_agents_name ON agents USING gin(to_tsvector('english', name));

-- ============================================================
-- CONSTRAINTS
-- ============================================================

-- Add check constraint for username format (if it doesn't exist)
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'check_username_format'
  ) THEN
    ALTER TABLE users ADD CONSTRAINT check_username_format 
      CHECK (username ~ '^[a-zA-Z0-9_]{5,32}$');
  END IF;
END $$;

-- Add check constraint for agent_name in query_letters (prevent NULL/empty/whitespace-only)
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'check_agent_name_not_empty'
  ) THEN
    ALTER TABLE query_letters ADD CONSTRAINT check_agent_name_not_empty 
      CHECK (trim(agent_name) != '');
  END IF;
END $$;

-- ============================================================
-- SAMPLE DATA: Agents
-- ============================================================

INSERT INTO agents (name, agency) VALUES 
  ('Krista Van Dolzer', 'Pippin Properties'),
  ('Kristin Terrette', 'Prospect Agency'),
  ('Kristy Cambron', 'Hartline Literary Agency'),
  ('Kristin Nelson', 'Nelson Literary Agency'),
  ('Krista Goon', 'BookEnds Literary Agency')
ON CONFLICT DO NOTHING;
