-- PLC Self-Assessment schema
-- Run this in the Supabase SQL editor to set up all tables and policies.

-- PLCs table (before user_profiles due to FK)
CREATE TABLE IF NOT EXISTS plcs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- User profiles table (mirrors auth.users)
CREATE TABLE IF NOT EXISTS user_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'plc_admin', 'aiEDU_admin')),
  plc_id UUID REFERENCES plcs(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Submissions table
CREATE TABLE IF NOT EXISTS submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  plc_id UUID REFERENCES plcs(id),
  lesson_name TEXT NOT NULL,
  quadrants TEXT[] NOT NULL DEFAULT '{}',
  universal_look_fors JSONB NOT NULL DEFAULT '{}',
  quadrant_look_fors JSONB NOT NULL DEFAULT '{}',
  reflections JSONB NOT NULL DEFAULT '{}',
  submitted_at TIMESTAMPTZ DEFAULT NOW()
);

-- Invites table
CREATE TABLE IF NOT EXISTS invites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'plc_admin', 'aiEDU_admin')),
  plc_id UUID REFERENCES plcs(id),
  invited_at TIMESTAMPTZ DEFAULT NOW()
);

-- Helper functions used in RLS policies
CREATE OR REPLACE FUNCTION get_my_role()
RETURNS TEXT
LANGUAGE SQL
SECURITY DEFINER
STABLE
AS $$
  SELECT role FROM user_profiles WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION get_my_plc_id()
RETURNS UUID
LANGUAGE SQL
SECURITY DEFINER
STABLE
AS $$
  SELECT plc_id FROM user_profiles WHERE id = auth.uid();
$$;

-- Enable RLS
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE plcs ENABLE ROW LEVEL SECURITY;
ALTER TABLE submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE invites ENABLE ROW LEVEL SECURITY;

-- user_profiles policies
CREATE POLICY "users read own or admin reads all"
  ON user_profiles FOR SELECT TO authenticated
  USING (
    id = auth.uid()
    OR get_my_role() = 'aiEDU_admin'
    OR (get_my_role() = 'plc_admin' AND plc_id = get_my_plc_id())
  );

CREATE POLICY "users insert own profile"
  ON user_profiles FOR INSERT TO authenticated
  WITH CHECK (id = auth.uid());

CREATE POLICY "users update own or admin updates any"
  ON user_profiles FOR UPDATE TO authenticated
  USING (id = auth.uid() OR get_my_role() = 'aiEDU_admin');

-- plcs policies
CREATE POLICY "authenticated users read plcs"
  ON plcs FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "aiEDU admin insert plcs"
  ON plcs FOR INSERT TO authenticated
  WITH CHECK (get_my_role() = 'aiEDU_admin');

CREATE POLICY "aiEDU admin update plcs"
  ON plcs FOR UPDATE TO authenticated
  USING (get_my_role() = 'aiEDU_admin');

-- submissions policies
CREATE POLICY "users read own or scoped admin"
  ON submissions FOR SELECT TO authenticated
  USING (
    user_id = auth.uid()
    OR get_my_role() = 'aiEDU_admin'
    OR (get_my_role() = 'plc_admin' AND plc_id = get_my_plc_id())
  );

CREATE POLICY "users insert own submissions"
  ON submissions FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

-- invites policies
CREATE POLICY "admins and invitees read invites"
  ON invites FOR SELECT TO authenticated
  USING (
    get_my_role() = 'aiEDU_admin'
    OR (get_my_role() = 'plc_admin' AND plc_id = get_my_plc_id())
    OR email = (SELECT email FROM user_profiles WHERE id = auth.uid())
  );

CREATE POLICY "admins insert invites"
  ON invites FOR INSERT TO authenticated
  WITH CHECK (
    get_my_role() = 'aiEDU_admin'
    OR (get_my_role() = 'plc_admin' AND (plc_id = get_my_plc_id() OR plc_id IS NULL))
  );

CREATE POLICY "admins delete invites"
  ON invites FOR DELETE TO authenticated
  USING (
    get_my_role() = 'aiEDU_admin'
    OR (get_my_role() = 'plc_admin' AND plc_id = get_my_plc_id())
  );
