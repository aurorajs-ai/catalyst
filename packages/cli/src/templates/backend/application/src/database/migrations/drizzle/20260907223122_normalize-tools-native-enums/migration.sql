-- Custom SQL migration file, put your code below! --
DO $$ BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_attribute a
    JOIN pg_class c ON c.oid = a.attrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    JOIN pg_type t ON t.oid = a.atttypid
    WHERE n.nspname = 'public'
      AND c.relname = 'tools_key_value'
      AND a.attname = 'type'
      AND t.typtype = 'e'
  ) THEN
    ALTER TABLE public."tools_key_value" ALTER COLUMN "type" DROP DEFAULT;
    ALTER TABLE public."tools_key_value" ALTER COLUMN "type" TYPE varchar USING "type"::text;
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
      AND c.relname = 'tools_procedure'
      AND a.attname = 'type'
      AND t.typtype = 'e'
  ) THEN
    ALTER TABLE public."tools_procedure" ALTER COLUMN "type" DROP DEFAULT;
    ALTER TABLE public."tools_procedure" ALTER COLUMN "type" TYPE varchar USING "type"::text;
  END IF;
END $$;

DROP TYPE IF EXISTS public."enum_tools_key_value_type";
DROP TYPE IF EXISTS public."enum_tools_procedure_type";