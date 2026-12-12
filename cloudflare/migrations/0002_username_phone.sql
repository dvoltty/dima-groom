-- 0002: add public usernames and optional contact phone numbers.
-- Applied to the production groom-platform D1 database on 2026-12-12.
ALTER TABLE users ADD COLUMN username TEXT COLLATE NOCASE;
ALTER TABLE users ADD COLUMN phone TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_username ON users(username) WHERE username IS NOT NULL;
