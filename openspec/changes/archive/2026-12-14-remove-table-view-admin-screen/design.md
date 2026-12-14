# Design

## Context

See proposal.md (Why). The facts below were measured in the code and shape the approach.

- `blueprint/tools/table-view.module.yaml` already excludes every generated write
  (`excludedOperations`, plain strings) and declares five `additionalApis`. Its copy
  `packages/cli/src/templates/backend/module-definitions/tools/table-view.module.yaml` is
  byte-identical and is written by the packager (module-definitions sidecar), not by hand.
- The layer-qualified grammar lives in `packages/cli/src/generator/domain/excluded-operations.ts`:
  an item `{ operation, layers }` with layers `api | rest | graphql | app | ui`; `api` expands to
  `rest` + `graphql`. `ui` exists only for `FRONTEND_GATED_OPERATIONS` (`find`, `findById`, `get`,
  `paginate` among them); `count`, `max`, `min`, `sum` have `rest`, `graphql` and `app` only
  (`packages/cli/src/generator/utils/path-allowed.ts`), so `ui` on them would fail the load.
- The owner operations depend on two generated `@app` services:
  `get-visible/tools-get-visible-table-view.handler.ts:16` injects `ToolsGetTableViewsService`;
  `create-own`, `update-own`, `delete-own` and `set-active` inject `ToolsFindTableViewByIdService`.
  Excluding the `app` layer of `get` or `findById` would break them.
- Frontend emission with `paginate`/`findById` excluded from `ui`:
  - `isListComponentEmitted` (`property-filters.ts:1195`) and `isDetailComponentEmitted`
    (`:1209`) turn false, so `front.handler.ts:209-235` stops writing the list and detail
    components and the features barrel stops exporting them.
  - `generateFrontRoutes` (`engine/code-writer/code-writer.ts:1111`) REMOVES the owned list route
    when `paginate` is excluded from `ui` (`:1290-1297`) and every owned detail route when
    `findById` is excluded (`:1340-1371`); unused resolver imports are removed (`:1409-1428`). So
    `frontend/.../tools/tools.routes.ts` is fixed by the regen, not by hand. Its mirror
    `packages/cli/src/templates/frontend/packages/tools/.../tools.routes.ts` is a packager copy.
  - `__module_name__.graphql.ts.eta:38-47`, `list-config`, `detail-config` and `resolvers` gate
    each document on the same `ui` exclusions; the GraphQL documents of the `additionalApis`, which
    `TableViewToolsStore` imports, stay.
  - In view mode the form component is still emitted (`isFormComponentEmitted` only gates dialog
    mode, `front.handler.ts:178`). It is a dumb leaf with no consumer left; it compiles.
- The generator never deletes a file it stops emitting (no `unlink`/`rm` in `src/generator`
  besides the upgrade render). It only warns for orphan form and pivot files. The orphan
  controllers, resolvers, specs, frontend components and configs must be deleted by hand.
- Seed: `addSeedPermissions` (`code-writer.ts:228-260`) returns early when the seed already holds
  any `'tools.tableView.` permission. Keeping `tools.tableView.share` therefore keeps the regen
  from re-adding the CRUD block; the hand edit persists.
- IAM storage (Drizzle): `iam_permission` (`id uuid`, `name varchar(128)`, unique index
  `iam_permission_name`); pivot `iam_permission_role` (`permission_id`, `role_id`, composite PK)
  with `permission_id` → `iam_permission.id` `ON DELETE CASCADE`, created by
  `database/migrations/drizzle/20261020100911_add-iam-pivot-foreign-keys`. No other table
  references `iam_permission`.
- `iam_account.d_permissions` (jsonb) caches permission names per role plus `all`. It is recomputed
  at token issuance (`refreshPermissions: true` in the three create-token services and
  impersonation), and `AuthorizationPermissionsGuard` reads it.
- Tools migrations: `backend/src/database/migrations/<NNN>_<slug>.sql`, flat; `-- @up` and
  `-- @down` are both mandatory and non-empty (`tools-parse-migration-sql.function.ts`); the
  conflict key is the slug; boot registers it inactive; `run-scripts` runs active pending ones in
  one transaction. Existing files: `0002_…` (monorepo only, not shipped) and `0005_…` (shipped by
  `blueprint/packages/business-partner-portal.yaml`, declared under `backend.paths`). The backend
  application scaffold excludes `src/database/migrations/**` (`scripts/packager/backend/application.mjs:60`),
  so a migration reaches an installed project only through a package manifest path.
- The packager (`node scripts/packager/publish.mjs`) wipes and rewrites each published tree, so
  mirror files of deleted sources disappear by themselves; `cli-template-drift-check.yml` fails on
  any difference.

## Goals / Non-Goals

**Goals:**

- No API surface and no screen read views outside the owner operations.
- Existing databases lose the CRUD permission rows through a migration they run explicitly.

**Non-Goals:**

- Changing the owner operations or BR-TOOLS-TABLE-VIEW-001…007.
- Removing the generated `@app` read services or their handlers.
- Purging stale names from `iam_account.d_permissions` (see D5).
- Removing the `navigation.TableViews` i18n key or the now-unused form component (no consumer
  reads either; leaving them costs nothing measured).

## Decisions

### D1 — Exclude by layer, never the `app` layer

```yaml
excludedOperations:
  - create
  - createBatch
  - delete
  - deleteById
  - getRaw
  - update
  - updateAndIncrement
  - updateById
  - upsert
  - { operation: find, layers: [api, ui] }
  - { operation: findById, layers: [api, ui] }
  - { operation: get, layers: [api, ui] }
  - { operation: paginate, layers: [api, ui] }
  - { operation: count, layers: [api] }
  - { operation: max, layers: [api] }
  - { operation: min, layers: [api] }
  - { operation: sum, layers: [api] }
```

The YAML `description` drops "the administration screen is read-only" and states that views are
read only through the owner operations. Alternative rejected: scoping the generated reads by
account (would need hand-written constraints on eight generated resolvers for a screen nobody uses).
Alternative rejected: plain-string exclusion of `get`/`findById` (removes the `app` services the
owner operations inject).

### D2 — Regenerate, then delete orphans by hand

`pnpm cli:build`, then `catalyst generate back module --name=tools/table-view --force` and
`catalyst generate front module --name=tools/table-view --force`. Reconcile each `.origin` one file
at a time (`catalyst origin diff <path>`): adopt only hunks that remove the excluded operations;
reject drift. Revert the BC-scope files (`tools.seed.ts`, `tools.navigation.ts`,
`tools-icons.providers.ts`) unless the hunk belongs to this change. Then delete the files no longer
emitted (list below), because the generator leaves them on disk:

- `backend/src/@api/tools/table-view/controllers/tools-{count,max,min,sum}-table-view.controller.ts`,
  `tools-find-table-view{,-by-id}.controller.ts`, `tools-get-table-views.controller.ts`,
  `tools-paginate-table-views.controller.ts` (and any `.spec.ts` siblings);
- the eight matching `resolvers/*.resolver.ts` (and `.spec.ts`);
- `frontend/.../tools/table-view/features/table-view-{list,detail}.component.ts`.

The list is verified after the regen against what the regen actually wrote (`git status`), not
assumed: a file the regen rewrote is not an orphan.

### D3 — Seed: hand edit, persisted by the generator's idempotence

Remove the five CRUD entries from `/* #region tools.tableView */` in
`backend/src/@app/tools/tools.seed.ts`; keep `share`. The template copy under
`packages/cli/src/templates/backend/packages/tools/` is refreshed by the packager.

### D4 — Data migration `0006_delete_tools_table_view_crud_permissions.sql`

```sql
-- @up
DELETE FROM iam_permission_role
WHERE permission_id IN (
  SELECT id FROM iam_permission
  WHERE name IN ('tools.tableView.access', 'tools.tableView.get', 'tools.tableView.create',
                 'tools.tableView.update', 'tools.tableView.upsert', 'tools.tableView.delete')
);
DELETE FROM iam_permission
WHERE name IN ('tools.tableView.access', 'tools.tableView.get', 'tools.tableView.create',
               'tools.tableView.update', 'tools.tableView.upsert', 'tools.tableView.delete');
-- @down
SELECT 1;
```

- By name, not by id: the seed ids are deterministic in this repo, but a row created another way
  carries another id; the name is the unique key.
- The explicit pivot delete states the intent; the FK cascade would do the same on a schema that
  has the constraint. Both statements are idempotent (zero rows the second time).
- `@down` cannot be empty, and restoring the rows would recreate the orphans, so it is a no-op.
  Prefix `0006` follows the highest existing prefix (`0005`); the slug is unique.
- Shipped to installed projects by adding
  `src/database/migrations/0006_delete_tools_table_view_crud_permissions.sql` to
  `backend.paths` of `blueprint/packages/tools.yaml` (same mechanism as the
  business-partner-portal migration). Without it, installed projects that already seeded the rows
  keep them.
- Comments in the file must not contain the literal delimiter strings: the parser splits on the
  first occurrence.

### D5 — A stale cached name in `d_permissions` is accepted

After the migration, `d_permissions` of an account may still list `tools.tableView.get` until its
next token issuance (`refreshPermissions: true`). It protects no endpoint any longer. Its only
effect: `get-visible`/`create-own` derive `<bc>.<module>.get` from the `tableId`, so such an account
could store and read its own views (and tenant-shared ones) under a `tableId` `tools.tableView.<x>`
of a list that does not exist. It still never reads another account's personal view
(BR-TOOLS-TABLE-VIEW-001 holds in `get-visible`). No purge of `d_permissions` is added.

### D6 — Tests

The change is declarative except the migration SQL; TDD applies to that and to the observable
removal, in the existing e2e suite `backend/test/acceptance/tools/table-view.e2e-spec.ts`
(runner: `pnpm --filter aurora-back exec vitest run --config ./vitest.config.e2e.ts test/acceptance/tools/table-view.e2e-spec.ts`):

1. Red before the regen: a GraphQL query of `toolsPaginateTableViews` (and the other seven fields)
   is rejected as an unknown field; `POST /tools/table-views/paginate` answers 404.
2. Red before the SQL file exists: insert the six names plus `share` and a role assignment to
   `get` and to `share` (raw SQL), run the parsed `@up` of the migration file in a transaction,
   assert the six names and their pivot rows are gone and `share` with its assignment remains; run
   it again and assert no error. The whole body (setup, both runs, assertions) runs inside ONE transaction that always
   ends in ROLLBACK (a sentinel error), so the shared e2e database keeps its real permission rows.

Generated files are not tested (HR-CODEGEN-001: their behavior is the generator's; the CLI's own
tests already cover the layer-qualified exclusion). Frontend: `pnpm --filter aurora-front exec ng
build` proves the routes and barrels compile; `TableViewToolsStore` keeps its spec.

## Risks / Trade-offs

- [Regen with `--force` adopts template drift] → per-file reconciliation, relevance first
  (catalyst-cli skill); the PostToolUse hook blocks directory accepts.
- [An installed project calls one of the removed GraphQL fields] → **BREAKING**, stated in the
  proposal; no consumer exists in this repo (measured with `rg`).
- [The migration never runs in a database where nobody activates it] → accepted: the rows protect
  nothing (D5); activation is the documented tools workflow.
- [Mirror drift fails CI] → run the packager and commit its output in the same change.

## Migration Plan

1. Deploy the backend; the boot registers `delete_tools_table_view_crud_permissions` inactive.
2. Activate it (`toolsUpdateMigrationById`, `isActive: true`) and run
   `POST /tools/migration/run-scripts`.
3. Rollback of the code is a revert; the deleted permission rows are not restored (the `@down` is a
   no-op), which is harmless because no endpoint checks them.
