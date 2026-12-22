-- Migration: Enable Supabase Realtime for messages table
-- This allows WebSocket subscriptions to receive INSERT/UPDATE/DELETE events

-- Add messages table to the supabase_realtime publication for postgres_changes
-- This is required for Supabase Realtime subscriptions to work
ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;

-- Set REPLICA IDENTITY FULL so DELETE and UPDATE events include all column values
-- Without this, DELETE events only include the primary key and filters on sender_id/recipient_id won't work
ALTER TABLE public.messages REPLICA IDENTITY FULL;

-- Add comment explaining the realtime configuration
COMMENT ON TABLE public.messages IS 'Direct messages between users. Configured for Supabase Realtime with REPLICA IDENTITY FULL for WebSocket subscriptions.';
