-- The backend of the SPA holds the session, so the `aurora` application becomes a confidential
-- client. No SQL migration can read the environment: the secret stays null, and in `local-provider`
-- mode `OAuthCentralApplicationInitializer` stores the hash of OAUTH_APPLICATION_SECRET on boot.
-- A confidential `aurora` is left as it is, secret included.
UPDATE "o_auth_application"
SET "token_endpoint_auth_method" = 'CLIENT_SECRET_BASIC', "secret" = NULL, "updated_at" = now()
WHERE "code" = 'aurora' AND "token_endpoint_auth_method" = 'NONE';
