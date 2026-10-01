-- Custom SQL migration file, put your code below! --

-- Permissions the state machine held under the `tools` bounded context. The machine moved to the
-- `automation` bounded context (companion migration `20260930203947_move-state-machine-to-automation`),
-- and the `automation` seeder creates `automation.stateMachine*` at boot. The seed never deletes, so
-- these statements remove the old `tools.stateMachine*` permissions, which would otherwise stay
-- assignable to roles while guarding no endpoint. Counts measured on the development database at
-- authoring time: 36 permissions / 36 role links.
--
-- Roles hold no `automation.stateMachine*` permission after this purge until someone grants them
-- (permission-to-role assignment is manual; the seed ships `roleIds: []`).
--
-- `iam_account.d_permissions` is deliberately NOT touched: the OAuth token services rebuild it
-- from the account's current roles on every token issuance, so it self-corrects at the next login.

-- The pivot first: it references the permissions the next statement deletes.
DELETE FROM "iam_permission_role"
WHERE "permission_id" IN (
  SELECT "id" FROM "iam_permission" WHERE "name" LIKE 'tools.stateMachine%'
);
--> statement-breakpoint

DELETE FROM "iam_permission" WHERE "name" LIKE 'tools.stateMachine%';
