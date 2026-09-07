-- Native-enum legacy divergence (change: normalize-legacy-native-enums, subtask tools — see
-- design.md D4). tools_key_value.type and tools_procedure.type are modeled as varchar in their
-- *.schema.ts since the baseline; a Sequelize-era database still carries them as native Postgres
-- enum types (enum_tools_key_value_type, enum_tools_procedure_type). This reconciles the real
-- column type to varchar and drops the now-orphaned enum types.
--
-- Guard is on the column's REAL type (pg_type.typtype = 'e'), never on the type's name: correct
-- even if a legacy type was named off-convention, and a clean no-op on a database already
-- converted (there typtype is 'b'). Schema-qualified by nspname = 'public', matching the precedent
-- in 20260722165358_normalize-legacy-index-names and 20260830220002_add-impersonation-credential.
-- Neither column declares a default in its schema.ts, so none is reinstated after the TYPE change.
-- DROP TYPE has no CASCADE: if anything still depends on the type, the statement fails loudly
-- instead of dropping a dependency silently.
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
    ALTER TABLE public."tools_key_value" ALTER COLUMN "type" TYPE varchar USING "type"::text;
  END IF;
END $$;
--> statement-breakpoint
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
    ALTER TABLE public."tools_procedure" ALTER COLUMN "type" TYPE varchar USING "type"::text;
  END IF;
END $$;
--> statement-breakpoint
DROP TYPE IF EXISTS public."enum_tools_key_value_type";
--> statement-breakpoint
DROP TYPE IF EXISTS public."enum_tools_procedure_type";
