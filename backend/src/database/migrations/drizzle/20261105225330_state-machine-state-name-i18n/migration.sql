-- State names become per-locale (name_i18n). Order matters: add the new columns, backfill, then
-- drop `name`, all in the one transaction the migrator opens, so no row can lose its name.
ALTER TABLE "automation_state_machine_state" ADD COLUMN "name_i18n" jsonb;--> statement-breakpoint
ALTER TABLE "automation_state_machine_state" ADD COLUMN "name_i18n_search_text" text;--> statement-breakpoint
ALTER TABLE "automation_state_machine_state" ADD COLUMN "translated_locales" varchar(10)[];--> statement-breakpoint
-- The product-seeded states (the two boot registrations and an earlier seeding migration) get
-- their Spanish and English names, matched by machine entity_type + state code. A row whose
-- name is no longer the seeded English literal was renamed by the client: it falls through to the
-- generic rule below and keeps its edit.
UPDATE "automation_state_machine_state" AS s
SET "name_i18n" = jsonb_build_object('es', v.es, 'en', v.en)
FROM (VALUES
  ('BusinessPartnerPortalPurchaseInvoiceHeader', 'RECEIVED', 'Recibida', 'Received'),
  ('BusinessPartnerPortalPurchaseInvoiceHeader', 'EXTENDING', 'Ampliando', 'Extending'),
  ('BusinessPartnerPortalPurchaseInvoiceHeader', 'EXTRACTED', 'Extraída', 'Extracted'),
  ('BusinessPartnerPortalPurchaseInvoiceHeader', 'PROCESSING', 'Procesando', 'Processing'),
  ('BusinessPartnerPortalPurchaseInvoiceHeader', 'IN_REVIEW', 'En revisión', 'In review'),
  ('BusinessPartnerPortalPurchaseInvoiceHeader', 'BLOCKED', 'Bloqueada', 'Blocked'),
  ('BusinessPartnerPortalPurchaseInvoiceHeader', 'APPROVED', 'Aprobada', 'Approved'),
  ('BusinessPartnerPortalPurchaseInvoiceHeader', 'SENT', 'Enviada', 'Sent'),
  ('BusinessPartnerPortalPurchaseInvoiceHeader', 'ARCHIVED', 'Archivada', 'Archived'),
  ('BusinessPartnerPortalPurchaseInvoiceHeader', 'ERROR', 'Error', 'Error'),
  -- Seeded by migration 20261018195608_add-purchase-invoice-extension-states, not by a registration.
  ('BusinessPartnerPortalPurchaseInvoiceHeader', 'EXTENSION_IN_PROGRESS', 'Ampliación en curso', 'Extension in progress'),
  ('BusinessPartnerPortalPurchaseInvoiceHeader', 'EXTENSION_FAILED', 'Ampliación fallida', 'Extension failed'),
  ('FixtureStatefulItem', 'RECEIVED', 'Recibido', 'Received'),
  ('FixtureStatefulItem', 'READY', 'Listo', 'Ready'),
  ('FixtureStatefulItem', 'SENT', 'Enviado', 'Sent'),
  ('FixtureStatefulItem', 'ERROR', 'Error', 'Error'),
  ('FixtureStatefulItem', 'ARCHIVED', 'Archivado', 'Archived'),
  ('FixtureStatefulItem', 'PENDING_APPROVAL', 'Pendiente de aprobación', 'Pending approval')
) AS v(entity_type, code, es, en)
JOIN "automation_state_machine_machine" AS m ON m."entity_type" = v.entity_type
WHERE s."machine_id" = m."id" AND s."code" = v.code AND s."name" = v.en;--> statement-breakpoint
-- Every other row (a client state, or a declared one the client renamed) keeps its current name
-- as the Spanish one; nothing is translated on the client's behalf.
UPDATE "automation_state_machine_state"
SET "name_i18n" = jsonb_build_object('es', "name")
WHERE "name_i18n" IS NULL;--> statement-breakpoint
-- Derived columns, as the write handlers compute them: values joined by a space in key order
-- (es first) and the locale codes present.
UPDATE "automation_state_machine_state"
SET "name_i18n_search_text" = btrim(concat_ws(' ', "name_i18n"->>'es', "name_i18n"->>'en'), E' \t\r\n'),
    "translated_locales" = CASE
      WHEN "name_i18n" ? 'en' THEN ARRAY['es', 'en']::varchar(10)[]
      ELSE ARRAY['es']::varchar(10)[]
    END;--> statement-breakpoint
ALTER TABLE "automation_state_machine_state" DROP COLUMN "name";
