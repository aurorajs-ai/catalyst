-- Custom SQL migration file, put your code below! --
DO $$ BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_attribute a
    JOIN pg_class c ON c.oid = a.attrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    JOIN pg_type t ON t.oid = a.atttypid
    WHERE n.nspname = 'public'
      AND c.relname = 'o_auth_credential'
      AND a.attname = 'grant_type'
      AND t.typtype = 'e'
  ) THEN
    ALTER TABLE public."o_auth_credential" ALTER COLUMN "grant_type" DROP DEFAULT;
    ALTER TABLE public."o_auth_credential" ALTER COLUMN "grant_type" TYPE varchar USING "grant_type"::text;
  END IF;
END $$;

DO $$ BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_attribute a
    JOIN pg_class c ON c.oid = a.attrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    JOIN pg_type t ON t.oid = a.atttypid
    WHERE n.nspname = 'public'
      AND c.relname = 'o_auth_client'
      AND a.attname = 'grant_type'
      AND t.typtype = 'e'
  ) THEN
    ALTER TABLE public."o_auth_client" ALTER COLUMN "grant_type" DROP DEFAULT;
    ALTER TABLE public."o_auth_client" ALTER COLUMN "grant_type" TYPE varchar USING "grant_type"::text;
  END IF;
END $$;

DROP TYPE IF EXISTS public."enum_o_auth_credential_grant_type";
DROP TYPE IF EXISTS public."enum_o_auth_client_grant_type";
