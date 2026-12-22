-- Fictional sample data for LOCAL development only.
-- `npx supabase db reset` runs this file; it clears the agents table first.
TRUNCATE agents RESTART IDENTITY CASCADE;

INSERT INTO agents (name, agency) VALUES
  ('Avery Example', 'Sample Literary Agency'),
  ('Jordan Placeholder', 'Sample Literary Agency'),
  ('Morgan Testcase', 'Demo Book Agency'),
  ('Riley Mockwell', 'Demo Book Agency'),
  ('Casey Fixture', 'Fictional Literary Group');
