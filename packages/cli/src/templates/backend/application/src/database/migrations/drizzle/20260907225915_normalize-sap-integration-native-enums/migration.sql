-- Custom SQL migration file, put your code below! --
DO $$ BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_attribute a
    JOIN pg_class c ON c.oid = a.attrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    JOIN pg_type t ON t.oid = a.atttypid
    WHERE n.nspname = 'public'
      AND c.relname = 'sap_integration_sap_event_log'
      AND a.attname = 'status'
      AND t.typtype = 'e'
  ) THEN
    ALTER TABLE public."sap_integration_sap_event_log" ALTER COLUMN "status" DROP DEFAULT;
    ALTER TABLE public."sap_integration_sap_event_log" ALTER COLUMN "status" TYPE varchar USING "status"::text;
    ALTER TABLE public."sap_integration_sap_event_log" ALTER COLUMN "status" SET DEFAULT 'RECEIVED';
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
      AND c.relname = 'sap_integration_sap_sync_error'
      AND a.attname = 'source'
      AND t.typtype = 'e'
  ) THEN
    ALTER TABLE public."sap_integration_sap_sync_error" ALTER COLUMN "source" DROP DEFAULT;
    ALTER TABLE public."sap_integration_sap_sync_error" ALTER COLUMN "source" TYPE varchar USING "source"::text;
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
      AND c.relname = 'sap_integration_sap_sync_error'
      AND a.attname = 'stage'
      AND t.typtype = 'e'
  ) THEN
    ALTER TABLE public."sap_integration_sap_sync_error" ALTER COLUMN "stage" DROP DEFAULT;
    ALTER TABLE public."sap_integration_sap_sync_error" ALTER COLUMN "stage" TYPE varchar USING "stage"::text;
  END IF;
END $$;

DROP TYPE IF EXISTS public."enum_sap_integration_sap_event_log_status";
DROP TYPE IF EXISTS public."enum_sap_integration_sap_sync_error_source";
DROP TYPE IF EXISTS public."enum_sap_integration_sap_sync_error_stage";
-- Fourth type of the BC (D5): orphan, no live column uses it; it only needs to be dropped.
DROP TYPE IF EXISTS public."enum_sap_integration_sap_connection_type";
