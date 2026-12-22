-- ============================================================
-- ADD FEEDBACK_TYPE COLUMN TO QUERY_LETTERS
-- ============================================================
-- This migration adds a feedback_type column to store the user's
-- explicit selection of feedback type (Some feedback, Detailed feedback, No feedback)

-- Add feedback_type column
ALTER TABLE query_letters 
ADD COLUMN IF NOT EXISTS feedback_type VARCHAR(50);

-- Add index for feedback_type for filtering
CREATE INDEX IF NOT EXISTS idx_query_letters_feedback_type ON query_letters(feedback_type);

-- Add comment to document the column
COMMENT ON COLUMN query_letters.feedback_type IS 'Type of agent feedback: Some feedback, Detailed feedback, or No feedback';
