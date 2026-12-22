-- ============================================================
-- TIGHTEN WRITE ACCESS
-- ============================================================
-- RLS decides which rows a user can change, but not which columns. These
-- column privileges limit API users to the fields the app really changes.
-- (Revoking a single column has no effect while the whole table is granted,
-- so each block revokes the table privilege first.)

-- ------------------------------------------------------------
-- Messages: either party could rewrite the text or change the sender.
-- Now only the recipient can update a message, and only to mark it read.
-- ------------------------------------------------------------
DROP POLICY IF EXISTS "Users can update their own messages" ON public.messages;
DROP POLICY IF EXISTS "Recipients can mark messages as read" ON public.messages;
CREATE POLICY "Recipients can mark messages as read" ON public.messages
  FOR UPDATE USING (auth.uid() = recipient_id)
  WITH CHECK (auth.uid() = recipient_id);

REVOKE UPDATE ON TABLE public.messages FROM PUBLIC, anon, authenticated;
GRANT UPDATE (is_read) ON TABLE public.messages TO authenticated;

-- ------------------------------------------------------------
-- Notifications: users can only mark their own as read.
-- ------------------------------------------------------------
REVOKE UPDATE ON TABLE public.notifications FROM PUBLIC, anon, authenticated;
GRANT UPDATE (is_read) ON TABLE public.notifications TO authenticated;

-- ------------------------------------------------------------
-- Users: is_admin and email can't be written through the API.
-- id and created_at are needed by the sign-up upsert; RLS keeps id fixed.
-- ------------------------------------------------------------
REVOKE INSERT, UPDATE ON TABLE public.users FROM PUBLIC, anon, authenticated;
GRANT INSERT (id, username, created_at) ON TABLE public.users TO authenticated;
GRANT UPDATE (id, username, created_at) ON TABLE public.users TO authenticated;

-- ------------------------------------------------------------
-- Contact form: visitors can't set admin_notes or is_read, or send huge text.
-- NOT VALID applies the limit to new rows without rejecting existing ones.
-- ------------------------------------------------------------
REVOKE INSERT ON TABLE public.contact_messages FROM PUBLIC, anon, authenticated;
GRANT INSERT (subject, email, message, created_at)
  ON TABLE public.contact_messages TO anon, authenticated;

ALTER TABLE public.contact_messages
  DROP CONSTRAINT IF EXISTS check_contact_message_length;
ALTER TABLE public.contact_messages
  ADD CONSTRAINT check_contact_message_length
  CHECK (char_length(message) <= 10000) NOT VALID;

-- ------------------------------------------------------------
-- Internal helper: only the sign-up trigger needs this function.
-- ------------------------------------------------------------
REVOKE EXECUTE ON FUNCTION public.generate_unique_username(UUID, JSONB)
  FROM PUBLIC, anon, authenticated;
