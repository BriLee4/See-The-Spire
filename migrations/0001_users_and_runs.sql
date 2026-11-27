-- Accounts and run history (version one).
-- Apply locally:  npx wrangler d1 migrations apply see-the-spire-db --local
-- Apply to prod:  npx wrangler d1 migrations apply see-the-spire-db --remote
-- Wrangler records applied files in the d1_migrations table, so each file runs once.
-- Never edit a file that has been applied; add a new numbered file instead.

-- One row per person. Timestamps are unix seconds.
CREATE TABLE users (
  id           TEXT PRIMARY KEY,          -- random UUID made by the server
  display_name TEXT NOT NULL,
  avatar_url   TEXT,
  created_at   INTEGER NOT NULL DEFAULT (unixepoch())
);

-- How a user signs in. One user can link several providers (Discord now, Steam later),
-- and each provider account belongs to exactly one user.
CREATE TABLE user_identities (
  provider         TEXT NOT NULL CHECK (provider IN ('discord', 'steam')),
  provider_user_id TEXT NOT NULL,
  user_id          TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at       INTEGER NOT NULL DEFAULT (unixepoch()),
  PRIMARY KEY (provider, provider_user_id)
);
CREATE INDEX idx_user_identities_user ON user_identities(user_id);

-- One row per uploaded run. A run is owned by a user OR by an anonymous browser ID.
-- When an anonymous visitor signs up, their rows move from anon_id to user_id.
CREATE TABLE runs (
  id            TEXT PRIMARY KEY,         -- random UUID made by the server
  user_id       TEXT REFERENCES users(id) ON DELETE CASCADE,
  anon_id       TEXT,
  seed          TEXT NOT NULL,
  start_time    INTEGER NOT NULL,         -- from the .run file
  run_time      INTEGER NOT NULL DEFAULT 0,
  build_id      TEXT,
  game_mode     TEXT,
  character     TEXT NOT NULL,            -- e.g. IRONCLAD
  ascension     INTEGER NOT NULL,
  floor_reached INTEGER NOT NULL,
  win           INTEGER NOT NULL CHECK (win IN (0, 1)),
  abandoned     INTEGER NOT NULL DEFAULT 0 CHECK (abandoned IN (0, 1)),
  killed_by     TEXT,
  deck_json     TEXT NOT NULL,            -- JSON array of { id, upgrades }
  relics_json   TEXT NOT NULL,            -- JSON array of relic IDs
  uploaded_at   INTEGER NOT NULL DEFAULT (unixepoch()),
  CHECK (user_id IS NOT NULL OR anon_id IS NOT NULL)
);

-- The same run uploaded twice by the same owner is a duplicate.
-- seed + start_time identifies a run; partial indexes apply one rule per owner type.
CREATE UNIQUE INDEX idx_runs_user_unique ON runs(user_id, seed, start_time) WHERE user_id IS NOT NULL;
CREATE UNIQUE INDEX idx_runs_anon_unique ON runs(anon_id, seed, start_time) WHERE anon_id IS NOT NULL;

-- History page: newest runs first for one owner.
CREATE INDEX idx_runs_user_time ON runs(user_id, start_time DESC);
CREATE INDEX idx_runs_anon_time ON runs(anon_id, start_time DESC);
