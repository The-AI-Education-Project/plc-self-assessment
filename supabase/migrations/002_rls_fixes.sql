-- Run this in the Supabase SQL editor after 001_initial.sql

-- Allow users to edit and delete their own submissions
CREATE POLICY "users update own submissions"
  ON submissions FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "users delete own submissions"
  ON submissions FOR DELETE TO authenticated
  USING (user_id = auth.uid());

-- Fix plc_admin invite policy: remove the NULL plc_id loophole
-- so plc_admins can only invite to their own PLC
DROP POLICY IF EXISTS "admins insert invites" ON invites;

CREATE POLICY "admins insert invites"
  ON invites FOR INSERT TO authenticated
  WITH CHECK (
    get_my_role() = 'aiEDU_admin'
    OR (get_my_role() = 'plc_admin' AND plc_id = get_my_plc_id())
  );
