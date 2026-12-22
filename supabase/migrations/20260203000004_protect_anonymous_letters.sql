-- ============================================================
-- FIX: authors of anonymous letters could be identified
-- ============================================================
-- query_letters was publicly readable, including user_id. Anyone could look up
-- the author of a letter submitted anonymously.
--
-- Now the table itself is readable only by each letter's author. Everyone else
-- reads public_query_letters, which hides the author of anonymous letters.

DROP POLICY IF EXISTS "Public can view query letters" ON public.query_letters;
DROP POLICY IF EXISTS "Users can view own query letters" ON public.query_letters;
CREATE POLICY "Users can view own query letters" ON public.query_letters
  FOR SELECT USING (auth.uid() = user_id);

-- This view deliberately runs with its owner's rights (not security_invoker),
-- so it can list all letters. Only add columns that are safe for the public.
CREATE OR REPLACE VIEW public.public_query_letters
WITH (security_barrier = true) AS
SELECT
  q.id,
  -- Authors still see their own ID, so "my letters" keeps working.
  CASE
    WHEN q.submit_anonymously IS TRUE AND q.user_id IS DISTINCT FROM auth.uid() THEN NULL
    ELSE q.user_id
  END AS user_id,
  CASE
    WHEN q.submit_anonymously IS TRUE THEN 'Anonymous'
    ELSE u.username::text
  END AS username,
  q.agent_name,
  q.agency,
  q.genre,
  q.age_category,
  q.date_queried,
  q.date_responded,
  q.response_type,
  q.agent_feedback,
  q.feedback_type,
  q.query_letter_text,
  q.submit_anonymously,
  q.created_at,
  q.updated_at,
  (SELECT count(*) FROM public.query_comments c WHERE c.query_id = q.id) AS comment_count
FROM public.query_letters q
LEFT JOIN public.users u ON u.id = q.user_id;

REVOKE ALL ON public.public_query_letters FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.public_query_letters TO anon, authenticated;
