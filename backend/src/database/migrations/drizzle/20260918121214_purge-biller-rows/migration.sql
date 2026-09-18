-- Custom SQL migration file, put your code below! --

-- Rows the `biller` bounded context left behind in SHARED tables. The companion migration
-- `20260918120918_drop-biller-tables` removes the 13 `biller_*` tables and the invoice-number
-- sequence; these four statements remove what lived outside them. Counts measured on the
-- development database at authoring time: 95 / 95 / 1 / 5.
--
-- `iam_account.d_permissions` is deliberately NOT touched: it is a denormalised snapshot the
-- OAuth token services rebuild from the account's current roles on every token issuance, so it
-- self-corrects at the next login. A stale `biller.*` string in it grants nothing — no biller
-- endpoint exists to guard.

-- The pivot first: it references the permissions the next statement deletes.
DELETE FROM "iam_permission_role"
WHERE "permission_id" IN (SELECT "id" FROM "iam_permission" WHERE "name" LIKE 'biller.%');
--> statement-breakpoint

DELETE FROM "iam_permission" WHERE "name" LIKE 'biller.%';
--> statement-breakpoint

-- `root` is the natural key: it carries `uniqueIndex('iam_bounded_context_root')`, `name` is
-- only the display label.
DELETE FROM "iam_bounded_context" WHERE "root" = 'biller';
--> statement-breakpoint

-- The five runtime config keys the BC seeded through the `tools` key-value store
-- (due days, invoice-number format, proration base, VAT rate, VAT rounding).
DELETE FROM "tools_key_value" WHERE "key" LIKE 'biller.%';
