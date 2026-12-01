# Tasks

TDD is active for every hand-written task (red → green → refactor, `superpowers:test-driven-development`).
Unit runner: `pnpm --filter aurora-back test src/@app/tools/table-view/ src/@app/iam/` (add the
touched path when a task names another folder). Generated files (`@aurora-catalyst-generated`) are
not TDD'd. Before any `catalyst generate`: `pnpm cli:build`. Reconcile every `.origin` file by file
(`catalyst origin diff/accept/reject <path>`, never the subtree form), and after each regen check
`git status` for `tools.seed.ts`, `<bc>.navigation.ts` and `<bc>-icons.providers.ts`, rewritten from
a partial view with no `.origin`.

## 1. IAM: `dAncestorTenants` column

- [x] 1.1 Add `dAncestorTenants` to `blueprint/iam/account.module.yaml` after `dTenants` (`array` of `id`, `nullable: false`, `readOnly: true`, `defaultValue: []`, `hasAssistant: false`), with a description that states its derivation, its lifecycle (same as `dTenants`) and, verbatim, that it is NOT an authorization boundary: it only decides which shared table views an account sees, never which data it reads; verify the YAML loads with `catalyst generate back module --name=iam/account --force`
- [x] 1.2 Regenerate `iam/account` back and front, reconcile every `.origin`, and verify `iam-drizzle-account.schema.ts`, `iam-account.graphql` (output type only, not the inputs), `@api/graphql.ts` and `frontend/src/app/aurora.types.ts` carry the field while the create/update inputs do not (BR-IAM-ACCOUNT-012)
- [x] 1.3 Generate the migration with `pnpm db:generate --name add-iam-account-d-ancestor-tenants` and verify `migration.sql` adds `d_ancestor_tenants uuid[] NOT NULL DEFAULT '{}'` and `pnpm db:check` reports no drift

## 2. IAM: ancestor derivation and its call sites

- [x] 2.1 RED: write `iam-resolve-account-ancestor-tenants.function.spec.ts` (table-driven: chain up to root, shared ancestor once, direct tenant excluded even when ancestor of another, independent of `hasAddChildTenants`, empty input, self-parent, two-tenant cycle, dangling parent) and see it fail
- [x] 2.2 GREEN: implement `iamResolveAccountAncestorTenants(directTenantIds, tenantRows)` in `backend/src/@app/iam/shared/functions/`, export it through the shared barrel, reusing `IamTenantTreeRow`; verify 2.1 passes
- [x] 2.3 RED: extend `iam-create-account.handler.spec.ts` (ancestors persisted from the direct tenants; tenant rows read even with `hasAddChildTenants` false) and `iam-update-account-by-id.handler.spec.ts` (recomputed when `tenantIds` changes; untouched when the update does not touch tenant scope) and see them fail
- [x] 2.4 GREEN: compute `dAncestorTenants` in the create and update handlers from the same direct ids and tenant rows as `dTenants` (read the tenant table whenever there is a direct tenant), cite `@rule BR-IAM-ACCOUNT-015` on the touched functions; verify 2.3 and the existing escalation tests pass
- [x] 2.5 RED: extend `backend/src/@bridges/iam/account/adapters/iam-account-loader.adapter.spec.ts` (ancestors refreshed with `hasAddChildTenants` false; unchanged sets in another order → no write; only ancestors changed → one write and one eviction; both changed → one write; fail-soft returns both stored values; `'strict'` rethrows; no `refreshTenants` → no tenant query) and see it fail
- [x] 2.6 GREEN: extend `refreshTenants` and `mapToAuthenticatedAccount` in `iam-account-loader.adapter.ts`, cite `@rule BR-IAM-ACCOUNT-015` and `@rule BR-IAM-ACCOUNT-007`; verify `pnpm --filter aurora-back test src/@bridges/iam/account/` passes

## 3. Authentication: the principal carries `dAncestorTenants`

- [x] 3.1 RED: extend `aurora-hub-consumer.adapter.spec.ts` (the `iamMeAccount` selection includes `dAncestorTenants` and the principal carries the hub's value) and the anonymous-principal spec (empty list), and see them fail
- [x] 3.2 GREEN: add `dAncestorTenants: string[]` to `AuthenticatedAccount` (`account-loader.port.ts`), the anonymous principal, the scaffold's framework-default loader and the hub query; verify `pnpm --filter aurora-back test src/@aurora/modules/authentication/` passes and `pnpm --filter aurora-back exec tsc --noEmit` reports no missing field

## 4. `tools/table-view`: module and generation

- [x] 4.1 Write `blueprint/tools/table-view.module.yaml` per design D1/D2 (properties, descriptions explaining WHY, `hasTenant: false`, plain-id `ownerAccountId`/`tenantId`, every generated write and `getRaw` in `excludedOperations`, the five `additionalApis`, `front` icon and `displayField`); check index names ≤ 63 characters; verify it loads with `catalyst generate back module --name=tools/table-view`
- [x] 4.2 Generate back and front (`catalyst generate back|front module --name=tools/table-view`), add `table-view` to `blueprint/packages/tools.yaml` `backend.aggregates`, restore any rewritten BC-level file, and verify `pnpm --filter aurora-back exec tsc --noEmit` and the frontend build compile
- [x] 4.3 Generate the migration `pnpm db:generate --name add-tools-table-view` and verify `pnpm db:check` reports no drift
- [x] 4.4 Add `tools.tableView.share` to `backend/src/@app/tools/tools.seed.ts` under `#region tools.tableView` (fixed id, `roleIds: []`) and its i18n labels; verify the backend boots and the permission row exists (`pnpm db:query "select name from iam_permission where name = 'tools.tableView.share'"`)

## 5. `tools/table-view`: domain rules

- [x] 5.1 RED: specs for `toolsTableViewReadPermission` (three and four segments → `<bc>.<module>.get`), `toolsAssertTableViewTableId` (valid, uppercase first char, two segments, five segments, > 255) and `toolsAssertTableViewState` (accepted shape; `search`, `page`, `size`, unknown key, wrong types, `filter` > 2000, `sort` > 255, serialized > 16 KB rejected with 400), and see them fail
- [x] 5.2 GREEN: implement them in `@app/tools/table-view/domain/` with `TOOLS_TABLE_VIEW_SUDO_PERMISSION` and `TOOLS_TABLE_VIEW_SHARE_PERMISSION`; add the `tools.error.tableView*` i18n keys in `backend/src/i18n/{en,es}/tools.json`; verify 5.1 passes

## 6. `tools/table-view`: owner operations

- [x] 6.1 RED: handler spec for `get-visible` (403 without the derived permission, sudo included; the query carries the `tableId`, own personal views, shared views in direct tenant ids ∪ `dAncestorTenants`, never `dTenants`; empty tenants → no shared branch match) and see it fail
- [x] 6.2 GREEN: refine the scaffolded `get-visible` handler, controller and resolver (`@Auth()`, `@CurrentAccount()`, `tableId` argument, list output); the new `tools/table-view` rules get their ids only at promote, so no `@rule` is cited yet; verify 6.1 passes
- [x] 6.3 RED: handler spec for `create-own` (owner from the token whatever the payload says; personal view stored without tenant; 403 sharing without `tools.tableView.share`; 400 shared without tenant or with a non-direct tenant; 400 invalid state or tableId; `isDefault` never writable) and see it fail
- [x] 6.4 GREEN: refine the `create-own` scaffold; verify 6.3 passes
- [x] 6.5 RED: handler specs for `update-own` and `delete-own` (owner edits and deletes; another account → 404; sudo edits and deletes a shared view of another account and an ownerless one; sudo on a foreign personal view → 404; sudo changing `isShared`/`tenantId` of a foreign view → 400; owner unsharing clears the tenant; default view cannot become shared; derived permission checked on the stored `tableId`; delta with `Obj.diffAtomic`) and see them fail
- [x] 6.6 GREEN: refine the `update-own` and `delete-own` scaffolds with the caller-built repository constraint (design D10); verify 6.5 passes
- [x] 6.7 RED: handler spec for `save-default-columns` (deterministic id from account and `tableId`; one `upsert` on `id`; `filter` and `sort` of an existing row kept; personal, untenanted, `isDefault: true`; 403 without the derived permission) and see it fail
- [x] 6.8 GREEN: refine the `save-default-columns` scaffold using `uuid(seed)` from `@aurorajs.dev/core-back`; verify 6.7 passes

## 7. `tools/table-view`: account deletion

- [x] 7.1 RED: spec for the `iam.account.deleted` listener (deletes the account's non-shared views, sets `ownerAccountId` null on its shared views, touches no other account's rows) and see it fail
- [x] 7.2 GREEN: implement the listener with a locally typed payload (no `@app/iam` import, HR-BRIDGES-004) and register it with the module's services; verify 7.1 passes and `pnpm back:lint` reports no boundary violation

## 8. Acceptance test

- [x] 8.1 Write `backend/test/acceptance/tools/table-view.e2e-spec.ts`: raw-SQL tenants P ← C and siblings S1, S2 under P; accounts with `d_permissions` (`iam.tag.get`, `tools.tableView.share`) and `d_ancestor_tenants`; tokens via `createAccessTokenFixture`. Cases: a sibling (S2) does not see S1's shared view; a child (C) sees P's shared view; no derived permission → 403; deleting the owner account removes its personal view and leaves its shared view ownerless and still visible. Verify `pnpm --filter aurora-back test:e2e test/acceptance/tools/table-view.e2e-spec.ts` passes

## 9. Frontend layout store

If the owner declines, delete this group and record AC #8's frontend half as moved to T-463.

- [x] 9.1 RED: spec for `LocalStorageDataTableLayoutStore` (same key `au-data-table-state:<tableId>`, load/save/clear, storage errors degrade to "no layout") and see it fail
- [x] 9.2 GREEN: add the abstract `DataTableLayoutStore` port and the `localStorage` adapter in `frontend/src/@aurora/components/data-table/`, export them through the data-table barrel, bind the adapter as the scaffold default; verify 9.1 passes with `pnpm --filter aurora-front test --include=src/@aurora/components/data-table/**/*.spec.ts --watch=false`
- [x] 9.3 RED: extend `column-toggle.component.spec.ts` (restores a layout loaded through the port, applies a late layout on arrival, persists through the port, reset calls `clear`) and see it fail
- [x] 9.4 GREEN: make `au-column-toggle` persist through the port; verify 9.3 and the existing column-toggle specs pass
- [x] 9.5 RED: spec for `TableViewLayoutToolsStore` (load picks the `isDefault` row of `get-visible`; several changes within 500 ms produce one `save-default-columns` with the last layout; clear deletes the default view; a failed save does not throw) and see it fail
- [x] 9.6 GREEN: implement the adapter and the GraphQL documents of the five owner operations in `frontend/src/app/domains/admin/apps/tools/table-view/data-access/`, add the binding to `blueprint/packages/tools.yaml` `frontend.bindings`, re-render `aurora-port.providers.ts`; verify 9.5 passes and the frontend builds
- [x] 9.7 Update the localStorage section of `frontend/.claude/skills/catalyst-data-table-management/SKILL.md` (layout through the port, `tools` binding, no migration), run `catalyst-update-skill-registry`; verify the registry diff lists only that skill

## 10. Documentation

- [x] 10.1 Add a `table-view` section to `backend/.claude/skills/catalyst-tools/SKILL.md` (what it is, owner operations, visibility, share permission, default view, account cleanup, what does NOT belong) and update `blueprint/tools/CONTEXT.md`; run `catalyst-update-skill-registry`; verify the registry diff matches
- [x] 10.2 Update the technical notes of `blueprint/iam/CONTEXT.md` for `dAncestorTenants` (visibility only, never a data scope); verify the text names no consumer BC as a dependency of IAM beyond what the field description says
- [x] 10.3 Run the packager (`node scripts/packager/publish.mjs`) and verify `git status` shows the mirrored `@aurora` and `tools`/`identity` templates and the `cli-template-drift-check` workflow script passes locally

## 11. Reviews owed to the acceptance criteria

- [x] 11.1 AC #11 — run `/processes:check` and `/business-rules:check` over the `tools` diff; record «sin cambios» or the updated ids in the Backlog task
- [x] 11.2 AC #12 — run `/processes:check` and `/business-rules:check` over the `iam` diff; record the result in the Backlog task
- [x] 11.3 AC #13 — review the `tools` manual with `catalyst-user-manual` (task, diff and chapter); write the `table-view` admin chapter if the screen is in the navigation tree; record the result
- [x] 11.4 AC #14 — review the `iam` manual with `catalyst-user-manual`; record «sin cambios» or the chapters updated
- [x] 11.5 Verify `pnpm --filter aurora-back test src/@app/tools/table-view/ src/@app/iam/`, the e2e of 8.1, Prettier and the barrels lint pass on the whole diff

## 12. Verification gates (fresh context, never the implementer)

- [x] 12.1 SPEC CONFORMITY: a read-only verifier (Read/Grep/Glob plus scoped test runs) walks every requirement and scenario of the five delta specs and classifies each as implemented, partial or missing with file:line and covering test; checked boxes are not evidence; anything partial or missing returns to its group before 12.2
- [ ] 12.2 SECURITY REVIEW: `/security-review` over the change's diff (it touches `AuthenticatedAccount`, the account loader, the hub query and new authenticated endpoints); fix every confirmed finding before 12.3
- [ ] 12.3 FINAL VERIFICATION: `judgment-day` with two blind judges (Complex), the orchestrator verifies every severe finding, fixes, one scoped re-judge; judges also answer, per new test, "would it fail if the logic broke?"

## Workflow follow-up

- AC #15 — after archive, document the change with `catalyst-docs-from-spec` (it touches `backend/src/@aurora/`, `frontend/src/@aurora/` and `.claude/`) and record the docs pull request number or «sin cambios» in the Backlog task.
- After archive, run `/business-rules:promote` for the six `Nuevas` rules of the proposal and record the promoted ids in the Backlog task.
