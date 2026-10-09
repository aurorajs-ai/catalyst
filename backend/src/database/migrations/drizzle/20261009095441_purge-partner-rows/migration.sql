-- Custom SQL migration file, put your code below! --

-- Rows the retired `partner` bounded context left behind in SHARED tables. The companion migration
-- generated just before this one drops its table; these statements remove its permissions
-- and its bounded-context row, which the seed no longer declares and which would otherwise stay
-- assignable to roles while guarding no endpoint. Counts measured on the development database at
-- authoring time: 7 permissions, 0 role links, 1 bounded context.
--
-- No foreign key references `iam_permission` or `iam_bounded_context`, so the order below is
-- logical (children before parents), not a constraint requirement.
--
-- `iam_account.d_permissions` is deliberately NOT touched: the OAuth token services rebuild it
-- from the account's current roles on every token issuance, so it self-corrects at the next login.

-- The pivot first: it references the permissions the next statement deletes.
DELETE FROM "iam_permission_role"
WHERE "permission_id" IN (
  SELECT "id" FROM "iam_permission" WHERE "name" LIKE 'partner.%'
);
--> statement-breakpoint

DELETE FROM "iam_permission" WHERE "name" LIKE 'partner.%';
--> statement-breakpoint

DELETE FROM "iam_bounded_context" WHERE "root" = 'partner';
