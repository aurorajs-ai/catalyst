-- Custom SQL migration file, put your code below! --

-- Extraction step 2 adds two states and five transitions to the purchase invoice machine. The
-- machine's `initialConfiguration` is seeded only when the machine does not exist yet
-- (BR-AUTOMATION-STATE-MACHINE-005), so a database that already has the machine never receives
-- them from the registration: this migration adds them. On a database without the machine every
-- statement inserts nothing, because the registration will seed all of it at boot.
--
-- Idempotent and non-destructive: a state is inserted only when the machine has no state with that
-- code, and a transition only when the exact (from, to, mode) edge is missing, so whatever the
-- client already edited stays as it is. No transition gets roles (BR-AUTOMATION-STATE-MACHINE-003):
-- the two manual ones are fail-closed until an administrator assigns roles. The values mirror
-- `BusinessPartnerPortalPurchaseInvoiceHeaderStateMachineRegistration`.

INSERT INTO "automation_state_machine_state"
  ("id", "machine_id", "category_id", "code", "name", "color", "is_initial", "is_minimum", "sort", "created_at", "updated_at")
SELECT
  gen_random_uuid(), "m"."id", "c"."id", "v"."code", "v"."name", "v"."color", false, false, "v"."sort", NOW(), NOW()
FROM "automation_state_machine_machine" AS "m"
CROSS JOIN (
  VALUES
    ('EXTENSION_IN_PROGRESS', 'Extension in progress', '#06b6d4', 12, 'ENTRY'),
    ('EXTENSION_FAILED', 'Extension failed', '#e11d48', 13, 'REVIEW')
) AS "v"("code", "name", "color", "sort", "category_code")
INNER JOIN "automation_state_machine_category" AS "c"
  ON "c"."machine_id" = "m"."id" AND "c"."code" = "v"."category_code"
WHERE "m"."entity_type" = 'BusinessPartnerPortalPurchaseInvoiceHeader'
  AND NOT EXISTS (
    SELECT 1
    FROM "automation_state_machine_state" AS "s"
    WHERE "s"."machine_id" = "m"."id" AND "s"."code" = "v"."code"
  );
--> statement-breakpoint

INSERT INTO "automation_state_machine_transition"
  ("id", "machine_id", "from_state_id", "to_state_id", "is_automatic", "created_at", "updated_at")
SELECT
  gen_random_uuid(), "m"."id", "from_state"."id", "to_state"."id", "e"."is_automatic", NOW(), NOW()
FROM "automation_state_machine_machine" AS "m"
CROSS JOIN (
  VALUES
    ('EXTRACTED', 'EXTENSION_IN_PROGRESS', true),
    ('EXTENSION_IN_PROGRESS', 'EXTRACTED', true),
    ('EXTENSION_IN_PROGRESS', 'EXTENSION_FAILED', true),
    ('EXTENSION_FAILED', 'EXTENSION_IN_PROGRESS', false),
    ('EXTENSION_FAILED', 'EXTRACTED', false)
) AS "e"("from_code", "to_code", "is_automatic")
INNER JOIN "automation_state_machine_state" AS "from_state"
  ON "from_state"."machine_id" = "m"."id" AND "from_state"."code" = "e"."from_code"
INNER JOIN "automation_state_machine_state" AS "to_state"
  ON "to_state"."machine_id" = "m"."id" AND "to_state"."code" = "e"."to_code"
WHERE "m"."entity_type" = 'BusinessPartnerPortalPurchaseInvoiceHeader'
  AND NOT EXISTS (
    SELECT 1
    FROM "automation_state_machine_transition" AS "t"
    WHERE "t"."from_state_id" = "from_state"."id"
      AND "t"."to_state_id" = "to_state"."id"
      AND "t"."is_automatic" = "e"."is_automatic"
  );
