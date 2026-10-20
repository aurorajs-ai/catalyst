-- Custom SQL migration file, put your code below! --

-- Orphan links of the two IAM pivots, purged BEFORE the companion migration
-- `add-iam-pivot-foreign-keys` adds the four foreign keys (an orphan row would make the
-- `ADD CONSTRAINT` fail). Counts measured on the development database on 2026-10-20:
--   iam_permission_role: 25 orphans by permission_id (of 996 rows), 0 by role_id
--   iam_tenant_account:   1 orphan by account_id (of 30 rows),      0 by tenant_id
-- Only rows whose referenced record does not exist are deleted; the other rows are untouched.

DELETE FROM "iam_permission_role" pr
WHERE NOT EXISTS (SELECT 1 FROM "iam_permission" p WHERE p."id" = pr."permission_id");
--> statement-breakpoint

DELETE FROM "iam_permission_role" pr
WHERE NOT EXISTS (SELECT 1 FROM "iam_role" r WHERE r."id" = pr."role_id");
--> statement-breakpoint

DELETE FROM "iam_tenant_account" ta
WHERE NOT EXISTS (SELECT 1 FROM "iam_tenant" t WHERE t."id" = ta."tenant_id");
--> statement-breakpoint

DELETE FROM "iam_tenant_account" ta
WHERE NOT EXISTS (SELECT 1 FROM "iam_account" a WHERE a."id" = ta."account_id");
