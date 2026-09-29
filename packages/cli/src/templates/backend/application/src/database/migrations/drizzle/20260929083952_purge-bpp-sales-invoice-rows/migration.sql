-- Custom SQL migration file, put your code below! --

-- Rows the retired `sales-invoice-header` and `sales-invoice-position` modules left behind in
-- SHARED tables. The companion migration `20260929083655_drop-bpp-sales-invoice` removes their two
-- tables; these statements remove their permissions, which the seed no longer declares and which
-- would otherwise stay assignable to roles while guarding no endpoint. Counts measured on the
-- development database at authoring time: 12 / 12.
--
-- `iam_account.d_permissions` is deliberately NOT touched: the OAuth token services rebuild it
-- from the account's current roles on every token issuance, so it self-corrects at the next login.

-- The pivot first: it references the permissions the next statement deletes.
DELETE FROM "iam_permission_role"
WHERE "permission_id" IN (
  SELECT "id" FROM "iam_permission" WHERE "name" LIKE 'businessPartnerPortal.salesInvoice%'
);
--> statement-breakpoint

DELETE FROM "iam_permission" WHERE "name" LIKE 'businessPartnerPortal.salesInvoice%';
