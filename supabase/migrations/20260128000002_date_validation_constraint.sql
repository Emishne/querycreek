-- ============================================================
-- DATE VALIDATION: Ensure date_responded >= date_queried
-- ============================================================
-- 
-- This migration adds a CHECK constraint to prevent invalid date combinations
-- where the response date is earlier than the query date.
-- 
-- Defense-in-depth: This constraint works alongside frontend validation
-- to ensure data integrity even for direct API/database operations.

-- First, fix any existing invalid data by setting response date = query date
UPDATE query_letters 
SET date_responded = date_queried 
WHERE date_responded IS NOT NULL 
  AND date_responded < date_queried;

-- Add CHECK constraint to query_letters table
-- Only validates when date_responded is not null
ALTER TABLE query_letters
ADD CONSTRAINT check_response_date_after_query_date
CHECK (date_responded IS NULL OR date_responded >= date_queried);
