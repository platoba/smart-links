import { pool } from './db';

const MIGRATION_SQL = `
-- S2 Smart Links Schema
CREATE SCHEMA IF NOT EXISTS s2;

CREATE TABLE IF NOT EXISTS s2.users (
  id            SERIAL PRIMARY KEY,
  email         VARCHAR(255) UNIQUE NOT NULL,
  api_key       VARCHAR(64) UNIQUE NOT NULL,
  plan          VARCHAR(20) DEFAULT 'free' CHECK (plan IN ('free', 'pro', 'enterprise')),
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS s2.links (
  id            SERIAL PRIMARY KEY,
  code          VARCHAR(20) UNIQUE NOT NULL,
  original_url  TEXT NOT NULL,
  affiliate_url TEXT,
  user_id       INTEGER REFERENCES s2.users(id) ON DELETE CASCADE,
  clicks_count  INTEGER DEFAULT 0,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS s2.clicks (
  id            SERIAL PRIMARY KEY,
  link_id       INTEGER REFERENCES s2.links(id) ON DELETE CASCADE,
  ip            VARCHAR(45),
  country       VARCHAR(2),
  city          VARCHAR(100),
  device        VARCHAR(20),
  os            VARCHAR(50),
  browser       VARCHAR(50),
  referrer      TEXT,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_links_code ON s2.links(code);
CREATE INDEX IF NOT EXISTS idx_links_user_id ON s2.links(user_id);
CREATE INDEX IF NOT EXISTS idx_clicks_link_id ON s2.clicks(link_id);
CREATE INDEX IF NOT EXISTS idx_clicks_created_at ON s2.clicks(created_at);
CREATE INDEX IF NOT EXISTS idx_clicks_link_created ON s2.clicks(link_id, created_at);

-- Seed a default API user
INSERT INTO s2.users (email, api_key, plan)
VALUES ('admin@s2.link', 's2_live_default_key_2026', 'enterprise')
ON CONFLICT (email) DO NOTHING;
`;

async function migrate() {
  console.log('[Migrate] Running S2 schema migration...');
  try {
    await pool.query(MIGRATION_SQL);
    console.log('[Migrate] Done.');
  } catch (err) {
    console.error('[Migrate] Failed:', err);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

migrate();
