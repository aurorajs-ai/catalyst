-- Custom SQL migration file, put your code below! --
DO $$ BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_attribute a
    JOIN pg_class c ON c.oid = a.attrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    JOIN pg_type t ON t.oid = a.atttypid
    WHERE n.nspname = 'public'
      AND c.relname = 'iam_account'
      AND a.attname = 'type'
      AND t.typtype = 'e'
  ) THEN
    ALTER TABLE public."iam_account" ALTER COLUMN "type" DROP DEFAULT;
    ALTER TABLE public."iam_account" ALTER COLUMN "type" TYPE varchar USING "type"::text;
  END IF;
END $$;

DROP TYPE IF EXISTS public."enum_iam_account_type";
