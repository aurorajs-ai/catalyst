-- Refresh tokens issued before this change store the raw value and have no SHA-256 digest or
-- family, so they cannot be presented again: purge them before the NOT NULL token_hash and
-- family_id columns are added by the next migration.
DELETE FROM "o_auth_refresh_token";
