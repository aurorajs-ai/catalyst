-- Custom SQL migration file, put your code below! --

-- Objects the retired `production-planning` bounded context left behind OUTSIDE its tables. The
-- companion migration `20261121180718_drop-production-planning` removes the twelve tables (their
-- triggers die with them); these statements remove what lived in shared tables, shared registries
-- and the public schema.
--
-- `iam_account.d_permissions` is deliberately NOT touched: the OAuth token services rebuild it
-- from the account's current roles on every token issuance, so it self-corrects at the next login.

-- The pivot first: it references the permissions the next statement deletes.
DELETE FROM "iam_permission_role"
WHERE "permission_id" IN (SELECT "id" FROM "iam_permission" WHERE "name" LIKE 'productionPlanning.%');
--> statement-breakpoint

DELETE FROM "iam_permission" WHERE "name" LIKE 'productionPlanning.%';
--> statement-breakpoint

-- `root` is the natural key: it carries `uniqueIndex('iam_bounded_context_root')`, `name` is
-- only the display label.
DELETE FROM "iam_bounded_context" WHERE "root" = 'production-planning';
--> statement-breakpoint

-- The one runtime config key the BC seeded through the `tools` key-value store (operator role id).
DELETE FROM "tools_key_value" WHERE "key" LIKE 'productionPlanning.%';
--> statement-breakpoint

-- The two trigger functions of the order codes. Their triggers lived on the dropped tables, so
-- nothing references them any more. The `trg_set_*` procedure files only created those triggers.
DROP FUNCTION IF EXISTS public.set_production_order_header_code();
--> statement-breakpoint

DROP FUNCTION IF EXISTS public.set_production_order_position_code();
--> statement-breakpoint

-- The YYYY/NNNN counter of the order header code, created by the retired
-- `0003_create_production_order_header_code_sequence.sql`.
DROP SEQUENCE IF EXISTS public.production_order_header_counter_seq;
--> statement-breakpoint

-- Registry rows of the boot-time loaders: the `.sql` files are gone, so the rows would only
-- describe scripts that no longer exist. Procedures are keyed by folder name; migrations by the
-- slug after the `<NNN>_` prefix.
DELETE FROM "tools_procedure" WHERE "name" LIKE 'production_planning_%';
--> statement-breakpoint

DELETE FROM "tools_migration" WHERE "name" = 'create_production_order_header_code_sequence';
