-- Existing refresh tokens cannot be mapped to the authorization code whose exchange issued them
-- (only a family_id was stored, and password-grant tokens have no code at all), so they are purged
-- before the NOT NULL authorization_code_id column with its foreign key is added by the next
-- migration. Access tokens already issued stay valid until they
-- expire; after that the user has to sign in again.
DELETE FROM "o_auth_refresh_token";
