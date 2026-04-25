-- Aurora v2 Database Schema
-- Run this in the Neon SQL editor AFTER enabling Neon Auth in the Neon Console.
-- Neon Auth creates the neon_auth schema and users_sync table automatically.

-- ============================================================
-- Drop old Prisma-managed tables
-- ============================================================
DROP TABLE IF EXISTS public."Universe" CASCADE;
DROP TABLE IF EXISTS public."Session" CASCADE;
DROP TABLE IF EXISTS public."VerificationToken" CASCADE;
DROP TABLE IF EXISTS public."Account" CASCADE;
DROP TABLE IF EXISTS public."User" CASCADE;

-- ============================================================
-- Universes
-- user_id is TEXT (no FK) because neon_auth.users_sync has ~1s async delay;
-- a hard FK would fail on first insert right after sign-up.
-- RLS enforces ownership instead.
-- ============================================================
CREATE TABLE IF NOT EXISTS public.universes (
  id          TEXT        PRIMARY KEY,
  user_id     TEXT        NOT NULL,
  data        JSONB       NOT NULL DEFAULT '{}',
  video_url   TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS universes_user_id_idx ON public.universes (user_id);

-- ============================================================
-- User profiles
-- Extended account metadata not managed by Neon Auth.
-- Created lazily on first authenticated API call.
-- ============================================================
CREATE TABLE IF NOT EXISTS public.user_profiles (
  user_id       TEXT        PRIMARY KEY,
  display_name  TEXT,
  avatar_url    TEXT,
  preferences   JSONB       NOT NULL DEFAULT '{}',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- Auto-update updated_at
-- ============================================================
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS universes_updated_at ON public.universes;
CREATE TRIGGER universes_updated_at
  BEFORE UPDATE ON public.universes
  FOR EACH ROW EXECUTE PROCEDURE public.set_updated_at();

DROP TRIGGER IF EXISTS user_profiles_updated_at ON public.user_profiles;
CREATE TRIGGER user_profiles_updated_at
  BEFORE UPDATE ON public.user_profiles
  FOR EACH ROW EXECUTE PROCEDURE public.set_updated_at();

-- ============================================================
-- Row Level Security
-- auth.user_id() is provided by Neon Auth — extracts sub from JWT.
-- ============================================================
ALTER TABLE public.universes     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "own_universes" ON public.universes;
CREATE POLICY "own_universes" ON public.universes
  FOR ALL USING (auth.user_id() = user_id);

DROP POLICY IF EXISTS "own_profile" ON public.user_profiles;
CREATE POLICY "own_profile" ON public.user_profiles
  FOR ALL USING (auth.user_id() = user_id);
