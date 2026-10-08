-- Custom SQL migration file, put your code below! --

-- Permissions of the rules-engine destination modules, removed in the same change as the modules
-- themselves (`drop-rules-engine-destinations`). The `automation` seeder creates permissions at boot
-- and never deletes, so without this purge `automation.rulesEngineMailbox*` and
-- `automation.rulesEngineDestinationCode*` (the second pattern also covers
-- `automation.rulesEngineDestinationCodeMailbox*`) would stay assignable to roles while guarding no
-- endpoint. Counts measured on the development database at authoring time (2026-10-07):
-- 18 permissions / 0 role links.
--
-- `iam_account.d_permissions` is deliberately NOT touched: the OAuth token services rebuild it
-- from the account's current roles on every token issuance, so it self-corrects at the next login.

-- The pivot first: it references the permissions the next statement deletes.
DELETE FROM "iam_permission_role"
WHERE "permission_id" IN (
  SELECT "id" FROM "iam_permission"
  WHERE "name" LIKE 'automation.rulesEngineMailbox%'
    OR "name" LIKE 'automation.rulesEngineDestinationCode%'
);
--> statement-breakpoint

DELETE FROM "iam_permission"
WHERE "name" LIKE 'automation.rulesEngineMailbox%'
  OR "name" LIKE 'automation.rulesEngineDestinationCode%';
