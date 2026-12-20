# Tasks

Runners: frontend scoped tests `pnpm --filter aurora-front test --include=<glob> --watch=false`;
frontend build `pnpm --filter aurora-front build`; CLI `pnpm cli:test` (after
`pnpm --dir packages/cli install`). TDD is active: every "red" task is run and seen failing before
its "green" task.

## 1. Dependency

- [x] 1.1 Set `"@tanstack/angular-table": "^9.3.2"` in `frontend/package.json` and run `pnpm install`; verify `pnpm-lock.yaml` resolves `@tanstack/angular-table@9.3.2` and `@tanstack/table-core@9.3.1` for `aurora-front` (`pnpm --filter aurora-front why @tanstack/angular-table`)

## 2. Facade (`data-table-engine-facade`)

- [x] 2.1 Red: write `frontend/src/@aurora/components/data-table/lib/table-engine.spec.ts` — `auroraRenderComponent`/`injectAuroraRenderContext`/`AuroraRender` are `toBe` the engine's `flexRenderComponent`/`injectFlexRenderContext`/`FlexRender`; a table built in a `TestBed` injection context with `auroraTableFeatures` exposes `getSize`, `pin`, `getIsPinned`, `toggleAllRowsSelected`, `getIsSorted`, `setPageIndex`, `setColumnOrder`, `toggleVisibility`, `setFilterValue`; `expectTypeOf` pins that `AuroraCellContext<Row>` equals `CellContext<AuroraFeatures, Row, unknown>`. Verify the spec fails (module missing)
- [x] 2.2 Green: create `lib/table-engine.ts` (shared feature set with the eight features and the sorted/filtered/paginated row-model slots, `AuroraFeatures`, the six aliases, the three re-exports; confirm slot names and any `sortFns`/`filterFns` registry against `@tanstack/table-core/dist`) and add `export * from './lib/table-engine'` to `components/data-table/index.ts`; verify 2.1 passes and `import { auroraRenderComponent } from '@aurora'` resolves

## 3. `@aurora` migration to v9

- [x] 3.1 Red: extend `lib/column-helpers.spec.ts` — `derivePinningState` maps `sticky: 'left'` to `start` and `sticky: 'right'` to `end` (seed `{ start: [], end: [] }`); add a spec for two pure functions in a new `lib/column-layout-pinning.ts` (`left/right` layout ↔ engine `start/end` state, missing keys → empty lists). Verify both fail
- [x] 3.2 Green: implement the mapping functions and migrate `derivePinningState`, `use-table-column-pinning.ts` (seed and doc comment), `use-data-table.ts` and `use-paginated-data-table.ts` pinning seeds to `start/end`; verify 3.1 passes
- [x] 3.3 Red: extend `components/column-toggle.component.spec.ts` — applying a stored layout `{ columnPinning: { left: ['name'] } }` pins `name` to `start`; pinning a column saves a layout whose `columnPinning` has only `left`/`right` keys. Verify it fails
- [x] 3.4 Green: migrate `column-toggle.component.ts` (`pin('start')`, `getIsPinned() === 'start'`, `getStartLeafColumns()`, `table.atoms.columnPinning/columnVisibility/columnOrder.get()`, mapping at `applyLayout`/save) and `data-table-views.component.ts` (`table.atoms` reads); verify 3.3 and the existing `data-table-views` specs pass
- [x] 3.5 Red: add `components/head-selection.component.spec.ts` covering none / some / all selected (checked and indeterminate per the spec's three scenarios). Verify "all selected" fails on the current `[indeterminate]` binding under v9
- [x] 3.6 Green: bind `[indeterminate]` to `getIsSomeRowsSelected() && !getIsAllRowsSelected()` in `head-selection`, `grid-pick-dialog` and `grid-select-multiple-elements`; verify 3.5 passes
- [x] 3.7 Red: extend the `useDataTable` spec — the table is built with `auroraTableFeatures` and `onSortingChange` with an updater function reaches `sort.set` with the resolved value. Verify it fails
- [x] 3.8 Green: migrate `use-data-table.ts` to `injectTable` (features and resolved columns hoisted out of the options initializer, no `getCoreRowModel`, every `on*Change` resolves both updater forms) and `use-static-data-table.ts`/`use-paginated-data-table.ts` types; verify 3.7 and the existing preset specs pass
- [x] 3.9 Migrate the remaining `@aurora` files to v9 and to the facade aliases: `types.ts` (`DataTableColumnDef<T extends RowData>` over `AuroraColumnDef`), atoms (`use-table-*`), `data-table.component.ts` (`getStart('start')`/`getAfter('end')`, `getIsPinned()` comparisons), `sort-button`, `row-selection`, `table-pagination` (`table.atoms.pagination.get()`), `table-export`, `cells/*` and generic cells constrained to `RowData`, `lib/relation-cell.ts`, `lib/merge-custom-field-columns.ts`, `lib/build-sort-order.ts`, `status-badge`, `report-viewer` (incl. specs); grep `@aurora` for destructured or bare-passed row/column/cell/header methods and fix each. Verify `pnpm --filter aurora-front test --include='src/@aurora/**/*.spec.ts' --watch=false` is green
- [x] 3.10 Verify every caller of `useDataTable`/`usePaginatedDataTable`/`useStaticDataTable` (`grep -rn "use\(Paginated\|Static\)\?DataTable(" frontend/src`) runs in an injection context (field initializer or constructor); move any that does not and record the list checked
  - Checked 98 call sites: 96 are field initializers (list/detail components, or `use-relationship-pivot` called from one) or already inside `runInInjectionContext` (`rebuildPaginatedTable`). Moved into `runInInjectionContext`: `report-viewer.component.ts` `rebuildStaticTable` and `table-report-widget.component.ts` (both run after an `await`/subscription, i.e. outside the injection context).

## 4. Generator templates (`frontend-module-generator`)

- [x] 4.1 Red: add `packages/cli/test/codegen/frontend/table-engine-imports.test.ts` — generating a module with row actions, selection, translations menu and boolean/enum/date columns emits no `@tanstack/angular-table` in any of the four files, imports `auroraRenderComponent`/`injectAuroraRenderContext`/`type AuroraCellContext` from `@aurora`, and a boolean-free aggregate imports neither `BooleanCell` nor `auroraRenderComponent`. Verify it fails with `pnpm cli:test`
- [x] 4.2 Green: change `__module_name__.columns.ts.eta`, `features/__module_name__-list.component.ts.eta`, `features/__module_name__-list-actions-cell.component.ts.eta` and `features/__module_name__-list-translations-cell.component.ts.eta` to emit the facade (importManager entries with `path: '@aurora'`, `injectAuroraRenderContext<AuroraCellContext<Aggregate>>()`), following `packages/cli/.claude/skills/eta-templating/SKILL.md` (no stray blank lines); verify 4.1 passes
- [x] 4.3 Update the golden fixtures under `packages/cli/test/generator/handlers/__fixtures__/` (`excluded-create-baseline`, `read-only-detail-baseline`) by regenerating them through the tests' own update path (not by hand-editing) and update `test/codegen/frontend/date-column.test.ts` expectations; verify `pnpm cli:test` is green
- [x] 4.4 Update `packages/cli/.claude/skills` and `frontend/.claude/skills/catalyst-data-table-management/SKILL.md` examples that show `flexRenderComponent`/`injectFlexRenderContext`/`CellContext` from `@tanstack/angular-table` to the facade, then run `catalyst-update-skill-registry`; verify `grep -rn "@tanstack/angular-table" frontend/.claude packages/cli/.claude` returns only the sentence stating that `@aurora` is the only importer

## 5. Regeneration and application code

- [x] 5.1 Run `pnpm cli:build`, then `catalyst generate` for every generated frontend module of this repository (per `.claude/skills/catalyst-cli/SKILL.md`); reconcile every `.origin` file per `references/origin-conciliation.md` (relevance first: only the facade hunk belongs to this change); verify `find frontend/src -name '*.origin.*'` is empty and `grep -rl "@tanstack/angular-table" frontend/src/app | xargs grep -l "@aurora-catalyst-generated"` returns nothing
- [x] 5.2 Migrate the 12 hand-written files under `frontend/src/app` (custom cells of `procedure`, `migration`, `sap-sync-state`, `rules-engine-decision`; `account.columns.ts`; `supplier-document-list.columns.ts`; `procedure-list`/`migration-list` components; the four `*-list-actions-cell.component.spec.ts`) to the facade; verify `grep -rln "@tanstack/angular-table" frontend/src --exclude-dir=@aurora` returns nothing and their specs pass
- [x] 5.3 Verify `pnpm --filter aurora-front build` finishes with no error and `pnpm --filter aurora-front test --watch=false` is green (acceptance criteria #1, #3, #6)
- [x] 5.4 Run `pnpm --dir packages/cli install` and `node scripts/packager/publish.mjs`; verify the mirror's `frontend/application/package.json` has `@tanstack/angular-table` `^9.3.2`, `grep -rl "@tanstack/angular-table" packages/cli/src/templates/frontend --exclude-dir=@aurora` returns nothing (reporting package files included), and `pnpm cli:test` stays green (acceptance criteria #5, #6)

## 6. Browser verification

- [x] 6.1 Start `pnpm dev` from the worktree and, on a server-paginated list (`iam/tag`), a list with declared `sticky` columns (`reporting/report`), a static table (`grid-pick-dialog`) and the report viewer, exercise sort, filter, paginate, show/hide, reorder, pin/unpin, export, apply a saved view created before the upgrade, and reload with a kept layout; verify each behaves as before
  - Result (2026-12-20, Chrome, `pnpm dev` of the worktree): OK on `iam/tag` for sort, global filter, paginate, select all (header indeterminate on a partial selection), hide/show, reorder, pin to start (stored layout keeps `left/right`), reload with the kept layout, CSV export (translated header, current page rows), saved view create/apply/reload, and a language switch (headers and translated cells change without reload, after fix rounds 1 and 3). Report viewer (`reporting`): renders, sorts, rebuilds on report change. `grid-pick-dialog` (role → link permissions): row select, indeterminate header, select all. No console errors.
- [x] 6.2 Measure the `Eager` question: set `au-row-selection` and `au-head-selection` to the default OnPush, click "select all" on a list, and record whether every row checkbox updates. If they do, keep OnPush and update the `frontend/CLAUDE.md` paragraph that names them as the only `Eager` case; if not, restore `Eager`. Record the result in the task
  - Result: OnPush is enough. Without `Eager`, select all checks and clears every row checkbox, and the header shows indeterminate. `Eager` removed and `frontend/CLAUDE.md` updated (commit `a71bc55eb`).

## 7. Reviews and verification

- [x] 7.1 Processes and business rules of `bc:framework`: run `/processes:check` and `/business-rules:check` over the branch; record "sin cambios" or the updated ids (acceptance criterion #7)
  - Result: sin cambios. `blueprint/framework` has no catalog; the diff touches no process or rule (blueprint only `.locks`, no backend).
- [x] 7.2 Processes and business rules of `bc:cli`: run `/processes:check` and `/business-rules:check` over the branch; record "sin cambios" or the updated ids (acceptance criterion #8)
  - Result: sin cambios. `blueprint/cli` has no catalog. The reporting files touched (viewer, table widget) change neither export nor config validation, so BR-REPORT-013/015 hold.
- [x] 7.3 SPEC CONFORMITY (fresh context, read-only verifier, not the implementer): walk every requirement and scenario of the four delta specs, classify each as implemented / partial / missing with file:line and covering test; send any partial or missing item back to implementation before 7.4
  - Result: no missing item. Two partial items were spec-text drift present on `main` (no `filters` atom in `useDataTable`; `auroraRenderComponent` is also imported for enum/date cells). The delta specs now describe the code; no code change (YAGNI).
- [x] 7.4 FINAL verification (fresh context, not the implementer): `judgment-day` with two blind judges, orchestrator verifies every severe finding, fix, one scoped re-judge; plus `/code-review high` because the diff touches `packages/`. Each judge checks that every new test would fail if the logic it covers broke
  - Result: `judgment-day` two blind judges -> APPROVED after 2 fix rounds; `/code-review high` -> round 3 fixes (translated cells, superseded widget run, facade import, docs); scoped re-judge of round 3 -> clean. Frontend 321 files / 4890 tests, CLI 5788 passing, build OK.
- [x] 7.5 Technical documentation reviewed with `catalyst-docs-from-spec` over the task and the diff, including the upgrade note for applications (regenerate frontend modules; migrate hand-written `@tanstack/angular-table` imports to `@aurora`); record "sin cambios" or the docs PR (acceptance criterion #9)
  - Result: actualizada aurorajs-ai/docs#57 (new guide `guides/frontend/upgrade-the-table-engine.md` EN/ES; `cell-renderers`, `tanstack-column-pinning`, `aurora-import-surface`, `composables` updated).

## Workflow follow-up

- Tick the acceptance criteria of T-512 with evidence before opening the PR to `main`.
- Archive the change with `/openspec-archive-change` after merge; no business-rule promotion is expected (`## Business rules affected` is `None`).
