-- The SPA becomes a public client (authorization code + PKCE) and the PASSWORD grant disappears.
-- Runs after the column migration, in the same boot transaction and before any seeder.

-- (0) Refuse to run while `aurora` already has an AUTHORIZATION_CODE client: the SPA needs its own,
-- and `aurora` is about to become a public application, so that client (e.g. a satellite's) would
-- be left borrowing it. Move that client to its own application first.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM "o_auth_application_client" p
    JOIN "o_auth_application" a ON a."id" = p."application_id"
    JOIN "o_auth_client" c ON c."id" = p."client_id"
    WHERE a."code" = 'aurora' AND c."grant_type" = 'AUTHORIZATION_CODE'
  ) THEN
    RAISE EXCEPTION 'spa-public-client: application "aurora" already has an AUTHORIZATION_CODE client; move that client to its own application before applying this migration';
  END IF;
END $$;
--> statement-breakpoint

-- (a) The `aurora` application declares no secret: it identifies itself with client_id only.
UPDATE "o_auth_application"
SET "token_endpoint_auth_method" = 'NONE', "secret" = NULL
WHERE "code" = 'aurora';
--> statement-breakpoint

-- (b) Give `aurora` the AUTHORIZATION_CODE client the SPA logs in through (step 0 guarantees it
-- has none; the grant-to-client resolution needs exactly one per grant type).
INSERT INTO "o_auth_client" ("id", "grant_type", "name", "is_master", "is_active", "redirect", "created_at", "updated_at")
SELECT 'a0000000-0000-4000-8000-000000000011', 'AUTHORIZATION_CODE', 'Aurora SPA Client', true, true,
  'http://localhost:4200/auth/callback', now(), now()
WHERE EXISTS (SELECT 1 FROM "o_auth_application" WHERE "code" = 'aurora');
--> statement-breakpoint
INSERT INTO "o_auth_application_client" ("application_id", "client_id")
SELECT a."id", 'a0000000-0000-4000-8000-000000000011'
FROM "o_auth_application" a
WHERE a."code" = 'aurora'
  AND EXISTS (SELECT 1 FROM "o_auth_client" WHERE "id" = 'a0000000-0000-4000-8000-000000000011')
  AND NOT EXISTS (
    SELECT 1 FROM "o_auth_application_client"
    WHERE "application_id" = a."id" AND "client_id" = 'a0000000-0000-4000-8000-000000000011'
  );
--> statement-breakpoint

-- (c) Re-point the accounts of every PASSWORD client to the AUTHORIZATION_CODE client of `aurora`
-- (iam_account.client_id has no FK, so nothing else would notice a dangling id). The scalar
-- subquery fails loudly if `aurora` ends up with more than one such client.
UPDATE "iam_account"
SET "client_id" = (
  SELECT c."id"
  FROM "o_auth_application_client" p
  JOIN "o_auth_application" a ON a."id" = p."application_id"
  JOIN "o_auth_client" c ON c."id" = p."client_id"
  WHERE a."code" = 'aurora' AND c."grant_type" = 'AUTHORIZATION_CODE'
)
WHERE "client_id" IN (SELECT "id" FROM "o_auth_client" WHERE "grant_type" = 'PASSWORD')
  AND EXISTS (
    SELECT 1
    FROM "o_auth_application_client" p
    JOIN "o_auth_application" a ON a."id" = p."application_id"
    JOIN "o_auth_client" c ON c."id" = p."client_id"
    WHERE a."code" = 'aurora' AND c."grant_type" = 'AUTHORIZATION_CODE'
  );
--> statement-breakpoint

-- (c2) Same re-point for the business-partner portal's provisioning client id, stored raw (type
-- STRING) in the tools key-value store: a deleted PASSWORD client id would leave new contacts with a
-- dangling client and make deprovision/sync skip or reject their accounts.
UPDATE "tools_key_value"
SET "value" = (
  SELECT c."id"::text
  FROM "o_auth_application_client" p
  JOIN "o_auth_application" a ON a."id" = p."application_id"
  JOIN "o_auth_client" c ON c."id" = p."client_id"
  WHERE a."code" = 'aurora' AND c."grant_type" = 'AUTHORIZATION_CODE'
)
WHERE "key" = 'businessPartnerPortal.iamProvisioning.oAuthClientId'
  AND "value" IN (SELECT "id"::text FROM "o_auth_client" WHERE "grant_type" = 'PASSWORD')
  AND EXISTS (
    SELECT 1
    FROM "o_auth_application_client" p
    JOIN "o_auth_application" a ON a."id" = p."application_id"
    JOIN "o_auth_client" c ON c."id" = p."client_id"
    WHERE a."code" = 'aurora' AND c."grant_type" = 'AUTHORIZATION_CODE'
  );
--> statement-breakpoint

-- (d) + (e) Delete the PASSWORD clients and their pivots. Tokens they issued stop refreshing.
DELETE FROM "o_auth_application_client"
WHERE "client_id" IN (SELECT "id" FROM "o_auth_client" WHERE "grant_type" = 'PASSWORD');
--> statement-breakpoint
DELETE FROM "o_auth_client" WHERE "grant_type" = 'PASSWORD';
