-- Run this in the Supabase SQL editor after 002_rls_fixes.sql

-- ── Fix 1: Tighten submission INSERT policy to require PLC assignment ───────
-- Prevents users without a PLC from inserting orphaned submissions via the API.
DROP POLICY IF EXISTS "users insert own submissions" ON submissions;

CREATE POLICY "users insert own submissions"
  ON submissions FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND get_my_plc_id() IS NOT NULL
  );

-- ── Fix 2: Database indexes for query-critical columns ──────────────────────
CREATE INDEX IF NOT EXISTS idx_submissions_user_id    ON submissions(user_id);
CREATE INDEX IF NOT EXISTS idx_submissions_plc_id     ON submissions(plc_id);
CREATE INDEX IF NOT EXISTS idx_submissions_submitted  ON submissions(submitted_at DESC);
CREATE INDEX IF NOT EXISTS idx_user_profiles_plc_id   ON user_profiles(plc_id);
CREATE INDEX IF NOT EXISTS idx_invites_email          ON invites(email);

-- ── Fix 3: Invite expiration ─────────────────────────────────────────────────
ALTER TABLE invites ADD COLUMN IF NOT EXISTS expires_at TIMESTAMPTZ;

-- Back-fill: give all existing uninvited rows 30 days from now
UPDATE invites SET expires_at = NOW() + INTERVAL '30 days' WHERE expires_at IS NULL;

-- Make expires_at default to 30 days on future inserts
ALTER TABLE invites ALTER COLUMN expires_at SET DEFAULT (NOW() + INTERVAL '30 days');

-- ── Fix 4: Unique constraint on invites(email) ───────────────────────────────
-- Remove any duplicate rows first (keep the most recently sent invite)
DELETE FROM invites a
USING invites b
WHERE a.invited_at < b.invited_at
  AND a.email = b.email;

-- Tie-break: if timestamps are identical, keep the row with the larger id
DELETE FROM invites a
USING invites b
WHERE a.invited_at = b.invited_at
  AND a.email = b.email
  AND a.id < b.id;

ALTER TABLE invites ADD CONSTRAINT invites_email_unique UNIQUE (email);
