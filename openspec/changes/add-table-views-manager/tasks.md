# Tasks

TDD is active (`superpowers:test-driven-development`): every RED task writes the failing test and
watches it fail before its GREEN task. Frontend runner, scoped to the file under work:
`pnpm --filter aurora-front test --include=<path>.spec.ts --watch=false`. Backend runner:
`pnpm --filter aurora-back test <path>`. CLI runner: `pnpm cli:test` (after
`pnpm --dir packages/cli install`). Files carrying `@aurora-catalyst-generated` are not TDD'd;
their template is.

## 1. Backend `tools/table-view`: the active view pointer

- [x] 1.1 Add the `activeViewId` property (design D2, description included) and the `tools/table-view/set-active` additional API (mutation, `put`) to `blueprint/tools/table-view.module.yaml`; run `pnpm cli:build`, regenerate back and front (`catalyst generate back|front module --name=tools/table-view --force`), reconcile each `.origin` hunk by hunk per `.claude/skills/catalyst-cli/SKILL.md`, revert the BC-scope files rewritten without `.origin`; verify `pnpm --filter aurora-back exec tsc --noEmit` compiles and `toolsSetActiveTableView` appears in the generated schema
- [x] 1.2 Generate the migration `pnpm db:generate --name add-tools-table-view-active-view`; verify `migration.sql` only adds the nullable `active_view_id` column and `pnpm db:check` reports no drift
- [x] 1.3 RED: handler spec for `set-active` (400 on a malformed `tableId`; 403 without the list's read permission, `iam.sudo` included, writing nothing; one upsert on the deterministic default id of the token account with `isDefault: true`, personal, untenanted, `state: {}` on insert and `activeViewId` = the given id or null; `conflictUpdateFields` limited to `activeViewId` and `updatedAt`; returns the row read back) and see it fail
- [x] 1.4 GREEN: refine the scaffolded `set-active` handler, service, DTO, controller and resolver (`@Auth()`, `@CurrentAccount()`, `ToolsSetActiveTableViewInput` in the `# AI customization` block of `tools-table-view.graphql`), citing `@rule BR-TOOLS-TABLE-VIEW-001` in the handler JSDoc; verify 1.3 passes with `pnpm --filter aurora-back test src/@app/tools/table-view/`
- [x] 1.5 (superseded by 12.1: the `save-default-columns` operation this pin protected is removed; the pointer now has a single writer, `set-active`)
- [x] 1.6 Extend `backend/test/acceptance/tools/table-view.e2e-spec.ts` (the cases that combined `save-default-columns` with `set-active` are removed by 12.1): set-active on a fresh account creates one default row; 403 without the derived permission; `get-visible` returns the default row with `activeViewId`; verify with `pnpm --filter aurora-back test:e2e test/acceptance/tools/table-view.e2e-spec.ts`
- [x] 1.7 Document `set-active` and the pointer in the table-view section of `backend/.claude/skills/catalyst-tools/SKILL.md` (owner operations table, default view rule, frontend `DataTableViewsStore` binding) and in `blueprint/tools/CONTEXT.md`; verify both describe the present state only (rewritten by 12.8 for the five operations)

## 2. Session surface: direct tenants

- [x] 2.1 RED: extend the `CurrentAccountIamAdapter` spec (`tenants` maps `iamMeAccount.tenants` to `{ id, name }`, empty before load) and the anonymous adapter spec (`tenants` empty, no query), and see them fail
- [x] 2.2 GREEN: add `tenants` to `CurrentAccountService` (`frontend/src/@aurora/modules/authentication/shared/current-account.service.ts`), the anonymous adapter and the IAM adapter; add `tenants { id name }` to `meAccountQuery` (`account.graphql.ts`); add the member to the port stubs of the dashboard specs; run `pnpm front:graphql:types`; verify 2.1 passes and `pnpm --filter aurora-front exec tsc --noEmit -p tsconfig.app.json` compiles

## 3. `DataTableViewsStore` port and scaffold default

- [x] 3.1 RED: spec for `NoDataTableViewsStore` (`available` false; `list` emits no views and no active id; `setActive` does nothing; `create`/`update`/`delete` error naming the missing `tools` binding) and see it fail
- [x] 3.2 GREEN: add the abstract `DataTableViewsStore` (with `TableViewState`, `SavedTableView`, `TableViewsSnapshot`) and `NoDataTableViewsStore` under `frontend/src/@aurora/components/data-table/services/`, exported through the data-table barrel (design D1); verify 3.1 passes
- [x] 3.3 RED: extend `packages/cli/test/generator/domain/frontend-composition.test.ts` so a scaffold without `tools` binds `DataTableViewsStore` to `NoDataTableViewsStore`, and see it fail with `pnpm cli:test`
- [x] 3.4 GREEN: add the default binding next to the scaffold layout store (renamed `SessionStorageDataTableLayoutStore` by 12.3); re-render `frontend/src/app/aurora-port.providers.ts`; verify 3.3 passes

## 4. Session-scoped copy and the new-session entry

- [x] 4.1 RED: extend `working-state-storage.spec.ts` (reads and writes `sessionStorage`, never `localStorage`; `view` is stored and restored; storage errors degrade to no copy) and see it fail
- [x] 4.2 GREEN: switch `working-state-storage.ts` to `sessionStorage` and add `view` to the stored keys (design D5); verify 4.1 passes
- [x] 4.3 RED: extend `resolve-list-working-state.spec.ts`, run in an injection context with a stubbed `DataTableViewsStore` (no params, no copy, store available → defaults with `awaitsActiveView` and `skipFetch`; store unavailable → defaults with neither; any owned URL param or a copy → parsed as today with neither; `view` alone counts as a URL param only when the store is available) and see it fail
- [x] 4.4 GREEN: implement it in `resolve-list-working-state.ts` keeping the synchronous signature (design D6); verify 4.3 and the existing resolver specs pass

## 5. Working-state binding: active view, snapshot and applying a view

- [x] 5.1 RED: extend `use-url-working-state.spec.ts`: `view` is owned only with an available store (URL and copy); `views` loads once when enabled; `applyView(view)` keeps search, page and size, applies filter and sort through the parser, refetches once, writes `view`/`filter`/`sort` to URL and copy and calls `setActive`; `applyView(null)` clears filter and sort; an invalid view filter shows `TableViews.InvalidFilterDiscarded` and never `InvalidFilterDiscarded`; a relation leaf waits for `findByIds` and a missing id discards with the view notice; `markActive` writes the id without fetching; an active id missing from the snapshot clears filter and sort, calls `setActive(null)` and shows `TableViews.ActiveViewUnavailable`; `awaitsActiveView` keeps `pending` true until the snapshot, then applies the server's active view (no `setActive`) and fetches exactly once; and see it fail
- [x] 5.2 GREEN: implement it in `use-url-working-state.ts`, extracting the parse-notify-hydrate-refetch path of `followQuery` into one internal path with a notice origin (design D4); verify 5.1 and the existing binding specs pass

## 6. Column toggle apply API and the view-state module

- [x] 6.1 RED: spec for `lib/table-view-state.ts` (`buildViewState` never carries search, page or size; `isViewModified` ignores search, page, size and `view`, compares filters canonically, reads an undecodable stored filter as modified, compares columns only when the reference has them, and uses the declared layout for «Vista predeterminada») and see it fail
- [x] 6.2 GREEN: implement `lib/table-view-state.ts` and export it through the barrel (design D8); verify 6.1 passes
- [x] 6.3 RED: extend `column-toggle.component.spec.ts` (`declaredLayout()` returns the snapshot; `applyLayout` drops unknown ids and returns them, keeps declared sticky columns pinned, keeps the declared visibility of columns the layout omits, and the change is persisted through `DataTableLayoutStore`; `reset()` is callable from outside) and see it fail
- [x] 6.4 GREEN: add the public surface to `column-toggle.component.ts` without changing its persistence (design D8); verify 6.3 and the existing toggle specs pass

## 7. The views manager component

- [x] 7.1 Add the `TableViews.*` keys of design D11 to `frontend/public/i18n/en.json` and `es.json` with the Spanish values of the acceptance criteria; verify both files parse and hold the same keys
- [x] 7.2 RED: `data-table-views.component.spec.ts` covering `data-table-views-manager`: renders nothing with an unavailable store; groups «Mis vistas»/«Del equipo» with «Vista predeterminada» first and the default row absent; active and modified marks; choosing a view calls `applyView` and `applyLayout` and warns on dropped columns; choosing «Vista predeterminada» calls `applyView(null)` and `reset()`; save dialog requires a name, shows the summary, offers the share switch only with `tools.tableView.share` and a direct tenant and the tenant selector only with several; «Guardar cambios en la vista» only on an editable, modified stored view, owner-only share fields; edit/delete only for the owner or `iam.sudo` on a shared view; delete confirmation with the shared warning; deleting the active view calls `markActive(null)`; and see it fail
- [x] 7.3 GREEN: implement `components/data-table-views.component.ts` (selector `au-data-table-views`, inline dialog and alert dialog, Spartan only) and export it through the barrel (design D7); verify 7.2 passes; accessibility by construction (Spartan controls, labelled inputs, `aria-label` on icon actions, sr-only marks), checked in the visual review 11.3 (the repo has no AXE tooling)

## 8. `tools` adapters

- [x] 8.1 RED: spec for `TableViewToolsStore` (`available` true; `list` maps `get-visible` to views without the default row and `activeViewId` from it; `create`/`update`/`delete` call the owner mutations; `setActive` calls `toolsSetActiveTableView` and logs a failure without throwing) and see it fail
- [x] 8.2 GREEN: implement `tools/table-view/data-access/table-view-tools-store.ts` and add `setActiveTableViewMutation` to `table-view.graphql.ts` (inside its customization region), citing `@rule BR-TOOLS-TABLE-VIEW-001` on `list`; verify 8.1 passes
- [x] 8.3 (superseded by 12.1: `TableViewLayoutToolsStore` is removed, so its `clear` no longer exists)
- [x] 8.4 (superseded by 12.1, see 8.3)
- [x] 8.5 Add the `DataTableViewsStore` → `TableViewToolsStore` binding to `blueprint/packages/tools.yaml` `frontend.bindings` and re-render `aurora-port.providers.ts`; verify the file binds it and the frontend builds (`pnpm --filter aurora-front build`)

## 9. Generator, regenerated lists and the packager mirror

- [x] 9.1 RED: extend `packages/cli/test/codegen/frontend/list-table-id-and-url-state.test.ts` (standalone module emits `<au-data-table-views>` beside `<au-table-search>` bound to its `tableId`, `urlState`, the `#columnToggle` reference and `filterableColumns()`, plus `relationFilterSources` only with relation filters; an embed-capable module gates it with `mode() === 'standalone'`; `[loading]` binds `urlState.pending()` for a module without custom fields) and see it fail
- [x] 9.2 GREEN: change `__module_name__-list.component.ts.eta` (design D9) and update the golden fixtures; verify 9.1 and the whole `pnpm cli:test` pass, including the rendered-frontend typecheck
- [x] 9.3 Run `pnpm cli:build` and regenerate the frontend modules of every bounded context with `--force`; reconcile every `.origin` file one by one (adopt only the toolbar, loading and import hunks; reject drift); revert the BC-scope navigation and icon files; verify `catalyst origin list --json` is empty and the frontend builds
- [x] 9.4 Edit the hand-written `tools/procedure` and `tools/migration` list components with the same toolbar and loading binding; verify the frontend builds and each list renders the manager
- [x] 9.5 Run the packager (`node scripts/packager/publish.mjs`); verify `git status` shows the mirrored `@aurora`, i18n and package templates and the `cli-template-drift-check` workflow script passes locally

## 10. Data-table skill

- [x] 10.1 Document the views manager in `frontend/.claude/skills/catalyst-data-table-management/SKILL.md` (the `view` param owned, the `sessionStorage` copy, the new-session entry from the active view, `DataTableViewsStore` and its two adapters, `au-data-table-views` and its inputs, `ColumnToggle.applyLayout`/`reset`/`declaredLayout`, the notices, the triggers in the description); run `catalyst-update-skill-registry`; verify the registry diff lists only the skills this change edited (this one and `catalyst-tools`)

## 11. Integration and verification

- [ ] 11.1 Run `/processes:check` and `/business-rules:check` over the branch and record the outcome in Backlog T-463 (expected: no process affected; BR-TOOLS-TABLE-VIEW-004 derogation and the two new rules pending promote); verify `pnpm br:validate` passes
- [ ] 11.2 Run the full suites once: `pnpm --filter aurora-back test`, `pnpm --filter aurora-front test --watch=false`, `pnpm cli:test`, and the table-view e2e; verify all green
- [x] 11.3 Visual review by a person: with `pnpm dev` from the worktree, a person checks the selector, both dialogs, the delete confirmation, the modified mark, the notices, a new session starting from the active view, and an embedded list without manager, in light and dark themes; record the outcome in T-463
- [ ] 11.4 SPEC CONFORMITY: in fresh context, a read-only verifier (Read/Grep/Glob plus Bash for scoped tests, never editing) walks every requirement and scenario of the delta specs (`data-table-views-manager`, `data-table-working-state`, `tools-table-views`, `frontend-current-user-display`, `frontend-module-generator`) and classifies each as implemented, partial or missing with evidence (file:line and covering test); checked boxes are not evidence; any partial or missing item returns to implementation before 11.5
- [ ] 11.5 SECURITY REVIEW: run `/security-review` over the change's diff in fresh context, not by the implementer (new authenticated `set-active` endpoint, permission-gated sharing and editing, `iam.sudo` handling); fix confirmed findings; verify their tests pass
- [ ] 11.6 FINAL VERIFICATION: `judgment-day` in fresh context (two blind judges, orchestrator verifies every severe finding, fix, one scoped re-judge) plus `/code-review high` because the diff touches `packages/`; the judges also check that each new test fails when its logic is broken; fix verified findings and verify the suites of 11.2 stay green

## 12. Session-scoped column state and removal of the server column path

Owner decision 2026-12-01 (proposal, "Decision record"). Removals need no RED; every behavior
change has one.

- [x] 12.1 Remove the server column path: delete `save-default-columns` from `blueprint/tools/table-view.module.yaml` `additionalApis`, regenerate back and front for `tools/table-view` (`pnpm cli:build`, then `catalyst generate back|front module --name=tools/table-view --force`), reconcile each `.origin` hunk by hunk per `.claude/skills/catalyst-cli/SKILL.md`, delete the `save-default-columns` handler, service, DTO/input, controller, resolver and specs, the `toolsSaveDefaultColumnsTableView` GraphQL operation, the e2e cases that exercise it, the frontend document in `table-view.graphql.ts` and `TableViewLayoutToolsStore` with its spec; run `pnpm front:graphql:types`; verify `tsc --noEmit` of both apps and `rg -i "save-default-columns|saveDefaultColumns|TableViewLayoutToolsStore"` finds nothing outside archives, the packager mirror and the lock files
- [x] 12.2 RED: spec for `SessionStorageDataTableLayoutStore` (reads and writes `sessionStorage`, never `localStorage`; a layout left in `localStorage` is not read; storage errors degrade to no layout; `clear` removes the session key) and see it fail
- [x] 12.3 GREEN: rename `LocalStorageDataTableLayoutStore` to `SessionStorageDataTableLayoutStore` and switch it to `sessionStorage`; update every reference (barrel, `aurora-port.providers.ts`, the CLI default bindings in `packages/cli/src/generator/domain/frontend-composition.ts` and its test, the specs that name it); verify 12.2 and `pnpm cli:test` (no failures beyond the three known packager-mirror ones)
- [x] 12.4 Remove the `DataTableLayoutStore` binding of `tools` from `blueprint/packages/tools.yaml` and re-render `frontend/src/app/aurora-port.providers.ts`; verify the file binds `SessionStorageDataTableLayoutStore` and `DataTableViewsStore` → `TableViewToolsStore` only
- [x] 12.5 RED: extend `use-url-working-state.spec.ts`: with `awaitsActiveView` and the server's active view found, `entryView` becomes that view (and stays `undefined` for no active view, «Vista predeterminada», a missing view, or a start with params or a copy); and see it fail
- [x] 12.6 GREEN: add `entryView` to the binding (design D6); verify 12.5 and the existing binding specs pass
- [x] 12.7 RED then GREEN in `data-table-views.component.spec.ts`: when `entryView` is set and has `columns`, the manager applies them through `applyLayout` and warns on dropped ids; with no `columns`, or no `entryView`, the toggle is untouched (declared columns); verify the test fails when the effect is removed
- [x] 12.8 Update the present-state docs: the table-view section of `backend/.claude/skills/catalyst-tools/SKILL.md` and `blueprint/tools/CONTEXT.md` (five owner operations, default row = active view pointer only, no `DataTableLayoutStore` binding by `tools`), remove the i18n/docs mentions of saving default columns, regenerate `.claude/skills/REGISTRY.md` (`catalyst-update-skill-registry`); verify `rg -i "save-default-columns|default columns"` finds none in those files
- [x] 12.9 Verify: backend and frontend `tsc --noEmit`, the touched specs plus `src/@aurora/components/data-table/**` and `src/@aurora/composables/**`, the table-view e2e, `pnpm br:validate`, `catalyst origin list --json` empty, `git status` clean

## Workflow follow-up

- Archive the change with `/openspec-archive-change` once the gates pass and the PR merges.
- Run `/business-rules:promote` (BR-TOOLS-TABLE-VIEW-004 derogated, two new `tools/table-view`
  rules; BR-TOOLS-TABLE-VIEW-001 "Implementa" pointers repointed to `set-active`) and record the promoted ids in Backlog T-463. The new rules get their ids only at
  promote, so the implementation cites only the existing ids.
- Document the archived change with `catalyst-docs-from-spec` of the docs project (acceptance
  criterion 11) and record the docs PR number in Backlog T-463.
