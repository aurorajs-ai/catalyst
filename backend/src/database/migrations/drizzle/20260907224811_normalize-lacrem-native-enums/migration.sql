-- Custom SQL migration file, put your code below! --
DO $$ BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_attribute a
    JOIN pg_class c ON c.oid = a.attrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    JOIN pg_type t ON t.oid = a.atttypid
    WHERE n.nspname = 'public'
      AND c.relname = 'lacrem_shipment'
      AND a.attname = 'status'
      AND t.typtype = 'e'
  ) THEN
    ALTER TABLE public."lacrem_shipment" ALTER COLUMN "status" DROP DEFAULT;
    ALTER TABLE public."lacrem_shipment" ALTER COLUMN "status" TYPE varchar USING "status"::text;
  END IF;
END $$;

DROP TYPE IF EXISTS public."enum_lacrem_shipment_status";