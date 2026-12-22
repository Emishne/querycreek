-- ============================================================
-- MESSAGING: Messages and Notifications
-- ============================================================

-- ============================================================
-- MESSAGES TABLE (User-to-User Messaging)
-- ============================================================

CREATE TABLE IF NOT EXISTS messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  recipient_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  subject VARCHAR(255) NOT NULL,
  message_text TEXT NOT NULL,
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_messages_sender_id ON messages(sender_id);
CREATE INDEX IF NOT EXISTS idx_messages_recipient_id ON messages(recipient_id);
CREATE INDEX IF NOT EXISTS idx_messages_created_at ON messages(created_at);
CREATE INDEX IF NOT EXISTS idx_messages_is_read ON messages(is_read);

-- Enable RLS
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

-- RLS Policies
DROP POLICY IF EXISTS "Users can view their own messages" ON messages;
DROP POLICY IF EXISTS "Users can send messages" ON messages;
DROP POLICY IF EXISTS "Users can update their own messages" ON messages;
DROP POLICY IF EXISTS "Users can delete their own messages" ON messages;

-- Users can view messages where they are sender or recipient
CREATE POLICY "Users can view their own messages" ON messages
  FOR SELECT USING (
    auth.uid() = sender_id OR 
    auth.uid() = recipient_id
  );

-- Users can send messages (insert)
CREATE POLICY "Users can send messages" ON messages
  FOR INSERT WITH CHECK (
    auth.uid() = sender_id
  );

-- Users can update their own messages (mark as read, etc.)
CREATE POLICY "Users can update their own messages" ON messages
  FOR UPDATE USING (
    auth.uid() = sender_id OR 
    auth.uid() = recipient_id
  );

-- Users can delete their own messages
CREATE POLICY "Users can delete their own messages" ON messages
  FOR DELETE USING (
    auth.uid() = sender_id OR 
    auth.uid() = recipient_id
  );

-- Trigger for messages updated_at
DROP TRIGGER IF EXISTS update_messages_updated_at ON messages;
CREATE TRIGGER update_messages_updated_at
  BEFORE UPDATE ON messages
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================================
-- NOTIFICATIONS TABLE
-- ============================================================

CREATE TABLE IF NOT EXISTS notifications (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  query_id UUID NOT NULL REFERENCES query_letters(id) ON DELETE CASCADE,
  agent_name TEXT NOT NULL,
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON notifications(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_is_read ON notifications(is_read);
CREATE INDEX IF NOT EXISTS idx_notifications_agent_name ON notifications(agent_name);

-- Enable RLS
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- RLS Policies
DROP POLICY IF EXISTS "Users can view their own notifications" ON notifications;
DROP POLICY IF EXISTS "Users can update their own notifications" ON notifications;
DROP POLICY IF EXISTS "Allow notification inserts" ON notifications;

CREATE POLICY "Users can view their own notifications" ON notifications
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own notifications" ON notifications
  FOR UPDATE USING (auth.uid() = user_id);

-- SECURITY NOTE: INSERT and DELETE policies are intentionally omitted.
-- Notifications are created ONLY by the notify_agent_followers() trigger function,
-- which uses SECURITY DEFINER to bypass RLS and insert notifications securely.
-- This prevents users from creating fake notifications for themselves or others.
-- Deletion is not allowed - notifications can only be marked as read (UPDATE).

-- Trigger for notifications updated_at
DROP TRIGGER IF EXISTS update_notifications_updated_at ON notifications;
CREATE TRIGGER update_notifications_updated_at
  BEFORE UPDATE ON notifications
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================================
-- NOTIFICATION TRIGGER FUNCTION
-- ============================================================

-- Function to notify followers when a new query is submitted
-- SECURITY DEFINER allows this function to insert notifications bypassing RLS
-- Privacy note: Only notifies users who follow the agent. Queries are public by design
-- in this application, but if privacy settings are added, update this trigger accordingly.
CREATE OR REPLACE FUNCTION notify_agent_followers()
RETURNS TRIGGER 
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Validate agent_name is not NULL or empty (after trimming whitespace)
  -- Skip notification if agent_name is invalid (don't fail the insert, just log)
  IF NEW.agent_name IS NULL OR trim(NEW.agent_name) = '' THEN
    RAISE WARNING 'notify_agent_followers: Skipping notification for query (id may not be assigned yet) - agent_name is NULL or empty';
    RETURN NEW;
  END IF;

  -- Privacy check: Only notify if query is not set to be hidden
  -- Currently all queries are public, but this check allows for future privacy settings
  -- If submit_anonymously is true, we still notify (the query content is public, just author hidden)
  
  -- Find all users who follow this agent
  -- Data model: Row exists in agent_follows = user is following (no 'none' status)
  -- Exclude the query author from receiving notifications about their own query
  INSERT INTO notifications (user_id, query_id, agent_name)
  SELECT 
    af.user_id,
    NEW.id,
    NEW.agent_name
  FROM agent_follows af
  WHERE af.agent_name = NEW.agent_name
    AND af.user_id != NEW.user_id;  -- Don't notify the author
  
  RETURN NEW;
END;
$$;

-- Trigger to automatically notify followers
DROP TRIGGER IF EXISTS trigger_notify_agent_followers ON query_letters;
CREATE TRIGGER trigger_notify_agent_followers
  AFTER INSERT ON query_letters
  FOR EACH ROW
  EXECUTE FUNCTION notify_agent_followers();

-- ============================================================
-- HELPER FUNCTIONS
-- ============================================================

-- SECURE version: Get unread notification count for CURRENT user
-- Uses auth.uid() internally - prevents checking other users' notification counts
-- Requires authentication. Returns 0 if not authenticated.
CREATE OR REPLACE FUNCTION get_current_user_unread_notification_count()
RETURNS INTEGER
LANGUAGE plpgsql
STABLE
AS $$
BEGIN
  -- Return 0 if not authenticated
  IF auth.uid() IS NULL THEN
    RETURN 0;
  END IF;
  
  RETURN (
    SELECT COUNT(*)
    FROM notifications
    WHERE user_id = auth.uid() AND is_read = FALSE
  );
END;
$$;

-- DEPRECATED: Legacy function for backward compatibility
-- SECURITY: Now validates that user_uuid matches auth.uid() to prevent
-- information disclosure. This makes it effectively identical to 
-- get_current_user_unread_notification_count() but with legacy signature.
-- Use get_current_user_unread_notification_count() instead for new code.
-- Will be removed in future version.
CREATE OR REPLACE FUNCTION get_unread_notification_count(user_uuid UUID)
RETURNS INTEGER
LANGUAGE plpgsql
STABLE
AS $$
BEGIN
  -- SECURITY: Validate that caller can only check their own notification count
  -- This prevents information disclosure about other users' notification activity
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;
  
  IF user_uuid != auth.uid() THEN
    RAISE EXCEPTION 'Not authorized: cannot access other users notification count';
  END IF;

  RETURN (
    SELECT COUNT(*)
    FROM notifications
    WHERE user_id = user_uuid AND is_read = FALSE
  );
END;
$$;

-- ============================================================
-- PERMISSIONS
-- ============================================================

-- Schema access:
-- - anon: Gets USAGE on public schema for accessing public data (e.g., query_letters, agents)
--         but does NOT get direct table permissions on notifications since notifications
--         are user-specific and require authentication
-- - authenticated: Gets USAGE plus explicit table permissions below
GRANT USAGE ON SCHEMA public TO anon, authenticated;

-- Notifications permissions (authenticated users only):
-- - SELECT: allowed via RLS (users can only see their own notifications)
-- - UPDATE: allowed via RLS (users can only mark their own notifications as read)
-- - INSERT: NOT granted - handled exclusively by notify_agent_followers() SECURITY DEFINER trigger
-- - DELETE: NOT granted - notifications cannot be deleted, only marked as read
-- Note: anon users have no access to notifications table
GRANT SELECT, UPDATE ON notifications TO authenticated;

-- Notification count functions
-- Secure version (recommended) - uses auth.uid() internally
GRANT EXECUTE ON FUNCTION get_current_user_unread_notification_count() TO authenticated;
-- Legacy version (deprecated) - accepts user_uuid parameter
GRANT EXECUTE ON FUNCTION get_unread_notification_count(UUID) TO authenticated;
