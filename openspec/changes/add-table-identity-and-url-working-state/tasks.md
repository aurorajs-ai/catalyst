# Tasks

Conventions for every group:

- Frontend test command (scope `--include` to the file under test, never put `--` before args):
  `pnpm --filter aurora-front test --include=<spec path> --watch=false`.
- CLI test command: `pnpm --dir packages/cli install` once per worktree, then `pnpm cli:test` from the root.
- TDD is active for hand-written logic: the failing spec task comes BEFORE its implementation task, and the
  spec is run red before the implementation is written. Files carrying the `@aurora-catalyst-generated`
  header are never TDD'd; they are regenerated and reconciled, and the generator change is tested at the
  `.eta` template level (group 11).
- Paths below are relative to `frontend/src/@aurora/components/data-table/` unless they start with another root.
- No task here covers what the design defers: the backend 400-vs-500 classification, saved views (T-462,
  T-463) and the AND/OR group UI (T-255).

## 1. Shared types, constants and the single filter vocabulary

- [x] 1.1 Write the failing `types.spec.ts` asserting `FILTER_OPERATORS` equals `contains, equals, startsWith, endsWith, greaterThan, lessThan`, `DEFAULT_PAGE_SIZE_OPTIONS` equals `[5, 10, 20, 10000]`, and a compile-time check (`expectTypeOf` / `// @ts-expect-error`) that `TableId` accepts `iam.tag.list` and `reporting.report.viewer.abc` and rejects `iam.tag` and `list`; verify it fails (symbols missing)
- [x] 1.2 Add `TableId`, `TableWorkingState`, `FilterTree`, `FilterGroup`, `FilterLeaf`, `FILTER_OPERATORS` and `DEFAULT_PAGE_SIZE_OPTIONS` to `types.ts` (leave `ServerTableState` untouched) and export them through `index.ts` (the `@aurora` barrel only, HR-BARRELS-002/005); verify `types.spec.ts` passes
- [x] 1.3 Make `components/table-filters.component.ts` read `FILTER_OPERATORS` in place of both hard-coded operator lists (`:14-21` and `:101-106`) and `components/table-pagination.component.ts` default its `pageSizes` input to `DEFAULT_PAGE_SIZE_OPTIONS`; verify the existing data-table specs still pass with `pnpm --filter aurora-front test --include=src/@aurora/components/data-table/**/*.spec.ts --watch=false`

## 2. Filter-tree codec (pure)

- [x] 2.1 Write the failing `lib/filter-tree-codec.spec.ts`: `encodeFilterTree` round trip through `decodeFilterParam` for a flat `and`, an `or` with a subgroup and non-ASCII values (`ñ`, emoji); output matches `^[A-Za-z0-9_-]+$` with no padding; `decodeFilterParam` returns `{ ok: false, reason }` for `!!!`, a string longer than 2000 characters, a length congruent to 1 mod 4, invalid UTF-8 bytes and valid base64url that is not JSON; verify it fails
- [x] 2.2 Implement `lib/filter-tree-codec.ts` (`encodeFilterTree`, `decodeFilterParam`) per design D2: length check before decoding, alphabet check, `TextDecoder('utf-8', { fatal: true })`, `JSON.parse` inside `try`, no tree interpretation; export through `index.ts`; verify `filter-tree-codec.spec.ts` passes

## 3. Strict allow-list parser (pure)

- [x] 3.1 Write the failing table-driven `lib/parse-working-state.spec.ts`, one row per rejection class, each asserting `filter: 'invalid'`, `issues` containing `'filter'`, no part of the input in `state`, and `Object.prototype` untouched: `!!!`, oversized (2001 chars), `bm90LWpzb24` (not JSON), `{"and":"x"}`, `{"and":[],"extra":1}`, empty group, `__proto__` key, `constructor` key, depth 3, 33 nodes, string value of 257 characters, empty-string value, non-string value (`{"v":123}`), non-filterable column, operator not in the column's allowed set, `or` under the default capability (`groupOperators: ['and']`), subgroup under the default `maxDepth` 1, and an injected `date` value rule rejecting `yesterday`; verify it fails
- [x] 3.2 Extend the same spec with the accepting and scalar cases: valid flat `and` returned unchanged and rebuilt from fresh literals (assert the returned object is not the parsed one); `filter: 'none'` when absent; `sort` valid (`name`, `-createdAt`), unknown column, non-sortable column and malformed prefix dropped; `page` valid, `-1`, `1.5`, `abc`, above `Number.MAX_SAFE_INTEGER` dropped; `size` in and out of `metadata.pageSizes` (`7`); `search` accepted as any string; `view` read, ignored and preserved; one bad leaf in an `or` discards the whole filter while a valid `search` and `sort` survive; no value rule injected accepts any non-empty string; verify it fails
- [x] 3.3 Extend the same spec with the deferred-prefix cases: unknown column with prefix `customField.` and everything else valid gives `filter: 'deferred'` with `deferredFilterRaw` kept; an invalid part elsewhere (bad operator, extra key) still gives `'invalid'`; unknown column without the prefix gives `'invalid'`; verify it fails
- [x] 3.4 Implement `lib/parse-working-state.ts` (`buildWorkingStateMetadata(columns, options)` with defaults `groupOperators: ['and']`, `maxDepth: 1`, `filterable` from `filterable: true`, `sortable` from `sortable: true`, per-column operators defaulting to `FILTER_OPERATORS`, `pageSizes`, `defaultPageSize`, `deferredColumnPrefixes`; and `parseWorkingState(params, metadata, valueRules?)`) following the check order of design D2/D3 (shape, extra keys, depth, node count, column, operator, value) and the `WorkingStateParseResult` shape of D3; export through `index.ts`; verify `parse-working-state.spec.ts` passes in full

## 4. Serializer and tree adapters (pure)

- [x] 4.1 Write the failing `lib/serialize-working-state.spec.ts`: defaults (`search ''`, sort `null`, page 0, size equal to `defaultPageSize`, filter `null`) are omitted; `{ search: 'acme', sort: { id: 'createdAt', desc: true }, page: 2, size: 25 }` yields `search=acme`, `sort=-createdAt`, `page=2`, `size=25`; a non-null filter yields a `filter` that `decodeFilterParam` reads back; verify it fails
- [x] 4.2 Implement `lib/serialize-working-state.ts` (`serializeWorkingState(state, defaults): WorkingStateParams`) and export it through `index.ts`; verify the spec passes
- [x] 4.3 Write the failing `lib/filter-tree-adapters.spec.ts`: `toFilterTree([])` is `null`; two `ColumnFilter`s become `{ and: [leaf, leaf] }` keeping UI-intent operators; `toColumnFilters` maps a flat root `and` 1:1 and resolves `columnLabel` from `LabeledColumn`; round trip `toColumnFilters(toFilterTree(x))` equals `x`; verify it fails
- [x] 4.4 Implement `lib/filter-tree-adapters.ts` (`toFilterTree`, `toColumnFilters`); leave `lib/build-filter-where.ts` unchanged (its existing `build-filter-where.spec.ts` must still pass); export through `index.ts`; verify both specs pass

## 5. localStorage copy keyed by tableId

- [x] 5.1 Write the failing `services/working-state-storage.spec.ts`: key is `au-data-table-working-state:<tableId>`; write then read returns the same params; two `tableId`s do not interfere; `getItem`/`setItem` throwing, corrupt JSON and a non-object value all degrade to "no copy" without throwing; verify it fails
- [x] 5.2 Implement `services/working-state-storage.ts` (`readWorkingStateCopy`, `writeWorkingStateCopy`) with every `localStorage` access inside `try/catch`; export through `index.ts`; verify the spec passes

## 6. Atoms and the paginated preset (initial state, observable working state)

- [x] 6.1 Write the failing additions to `composables/presets/use-paginated-data-table.spec.ts`: with `initialState { search: 'acme', sort: { id: 'createdAt', desc: true }, page: 2, size: 25, filter: <valid tree> }` the atoms reflect it before any fetch and the first `paginate` call receives offset 50, limit 25, order `createdAt` desc and the `buildFilterWhere` translation of the filter; `workingState()` emits the current search, sort (`sorting[0] ?? null`), page, size and filter after each setter; `setSort` and `setPage` exist; `hydrate(state)` sets the atoms without resetting the page and without calling `paginate`; search and filter changes still reset to page 0; the preset never touches the router or `window.location`; verify the new cases fail
- [x] 6.2 Write the failing spec for the optional initial `pageIndex` of `composables/atoms/data-table/use-table-pagination.ts` (new `use-table-pagination.spec.ts`; default stays page 0); verify it fails
- [x] 6.3 Add the optional initial `pageIndex` to `use-table-pagination.ts`; verify `use-table-pagination.spec.ts` passes
- [x] 6.4 Add `initialState`, `workingState`, `setSort`, `setPage` and `hydrate` to `composables/presets/use-paginated-data-table.ts` per design D6, hydrating the filter atom through `toColumnFilters`; keep the existing `seed`, `refetch`, setters and atom re-exports unchanged; verify the whole `use-paginated-data-table.spec.ts` passes (old cases included)

## 7. `au-table-filters` controlled value

- [x] 7.1 Write the failing `components/table-filters.component.spec.ts`: a `value` input of `ColumnFilter[]` is synced into `activeFilters` and rendered as chips without emitting `filtersChange`; setting it to `[]` clears the chips without emitting; a user-added filter still emits `filtersChange`; verify it fails
- [x] 7.2 Add `value = input<ColumnFilter[] | undefined>(undefined)` to `components/table-filters.component.ts`, synced into `activeFilters` by an effect that does not emit (mirrors `au-table-search`); verify the spec passes

## 8. `useUrlWorkingState` binding and notices

- [x] 8.1 Add the keys `InvalidFilterDiscarded` and `InvalidTableParamsDropped` at the root of `frontend/public/i18n/en.json` and `frontend/public/i18n/es.json`, beside `ActiveFilters`; verify both files stay valid JSON and the keys exist in both
- [x] 8.2 Write the failing `composables/presets/use-url-working-state.spec.ts` with a router stub: a state change navigates with `replaceUrl: true`, `relativeTo` the route and `queryParamsHandling: 'merge'`, writing `null` for default params and keeping `view` and foreign params; it does not navigate when the serialized params equal the current ones; each change calls `writeWorkingStateCopy`; with `enabled()` false (embed) it neither reads nor writes the URL nor the copy; entry with no working-state params and a stored copy parses the copy and writes it to the URL in the first effect run; explicit params win over the copy and update it; an invalid filter discards it, shows exactly one `toast.warning` with `InvalidFilterDiscarded` and rewrites the URL without `filter`; a dropped scalar shows `InvalidTableParamsDropped`; both together show one toast; an external `queryParamMap` change that differs from the last written params is applied through `hydrate` plus one `refetch()`, while the binding's own write is not re-applied; a deferred filter stays `pending()` until the catalog signal resolves, then parses `deferredFilterRaw` against metadata built from the custom-field columns, hydrates and fetches once if valid, or discards with the notice if invalid; a failed catalog resolves as "no definitions"; verify it fails
- [x] 8.3 Implement `composables/presets/use-url-working-state.ts` (`useUrlWorkingState(config): UrlWorkingStateBinding` exposing `pending()`) per design D6/D8, export it through the `composables/presets/index.ts` barrel (reaching `@aurora`), and cite no business rule (none governs it); verify `use-url-working-state.spec.ts` passes

## 9. Resolver helper

- [x] 9.1 Write the failing `lib/resolve-list-working-state.spec.ts`: query params present are parsed (not the copy); no working-state params and a stored copy parse the copy; neither gives defaults (page 0, default sort); `view` alone counts as no working-state params; a deferred filter returns the parsed state with `filter: 'deferred'` and signals "no fetch"; issues are returned and no UI is shown; verify it fails
- [x] 9.2 Implement `lib/resolve-list-working-state.ts` (`resolveListWorkingState(route, options): ResolvedWorkingState`) and export it through `index.ts`; verify the spec passes

## 10. Column-config key from the tableId

- [x] 10.1 Write the failing `components/column-toggle.component.spec.ts`: the persisted key is `au-data-table-state:<tableId>`; changing `router.url` or the query string does not change it; two toggles with different `tableId` persist independently; an entry under the old key `au-data-table-state:<url>:<tableId>` is ignored and the declared defaults apply; "Reset to default" removes the entry for the current key; verify it fails
- [x] 10.2 Update `components/column-toggle.component.ts`: build the key from `tableId` only, drop the `Router` injection, make `tableId` `input.required<string>()`, and update the doc comments (`:62`, `:237-241`) to the new key; update `components/column-toggle.stories.ts` to pass a `tableId`; verify `column-toggle.component.spec.ts` passes

## 11. Generator templates (`.eta`, tested at template level)

- [x] 11.1 Write the failing `packages/cli/test/codegen/frontend/list-table-id-and-url-state.test.ts` rendering `iam/tag`, `business-partner-portal/business-partner`, an embed-capable module and a `hasCustomFields` module (reuse `test/codegen/frontend/__fixtures__`), asserting: the list declares `protected readonly tableId` equal to `iam.tag.list` and `businessPartnerPortal.businessPartner.list`, bound to `<au-column-toggle [tableId]="tableId">`; `useUrlWorkingState` receives `tableId` and `enabled: () => this.mode() === 'standalone'` (embed) and keeps `ngOnInit` refetch in embed; the component always calls `paginated.seed(<data>.pagination)` and passes `initialState: workingState.state`; `[value]="paginated.filters.value()"` is bound to `au-table-filters`; the resolver calls `resolveListWorkingState`, builds the query with `buildSortOrder`, `buildSearchWhere`, `buildFilterWhere` and offset/limit, returns `{ pagination, workingState, ...<rel>Options }` in every shape and imports `get<Mod>StandaloneColumns` unconditionally when the columns file is emitted; a module that excludes the columns file keeps the fixed-default resolver; for `hasCustomFields` the resolver passes `deferredColumnPrefixes: [CUSTOM_FIELD_COLUMN_PREFIX]`, the catalog signal has no `initialValue`, carries no `catchError` and the table receives `[loading]="paginated.loading() || urlState.pending()"`; verify it fails
- [x] 11.2 Edit `packages/cli/src/templates/codegen/frontend/module/__module_name__/features/__module_name__-list.component.ts.eta` to emit `tableId` (`${toCamelCase(bc)}.${toCamelCase(module)}.list`), bind it to `au-column-toggle`, call `useUrlWorkingState` with the embed gate, hydrate `usePaginatedDataTable` with `initialState`, bind `au-table-filters [value]`, and handle the custom-field deferred signal; verify the list-related assertions of `list-table-id-and-url-state.test.ts` pass
- [x] 11.3 Edit `packages/cli/src/templates/codegen/frontend/module/__module_name__/data-access/__module_name__.resolvers.ts.eta` (the two list-resolver blocks around `:282-311` and `:377-395`) to read the parsed working state, build the query from it and return the unified `{ pagination, workingState, ...<rel>Options }` shape, keeping the route `resolve` key `pagination`; verify the resolver assertions of `list-table-id-and-url-state.test.ts` pass
- [x] 11.4 Run the existing codegen suites that cover the touched templates and update their expectations only where the unified resolver shape or the new list wiring is the intended difference: `pnpm cli:test` (includes `list-resolver-options-dialog-gate.test.ts`, `list-dead-router-and-inert-dialog.test.ts`, `list-detail-component-emission-gate.test.ts`, `resolvers-columns-excluded.test.ts`, `regeneration-is-deterministic.test.ts`, `custom-field-value-list.test.ts`, `data-tour-targets.test.ts`); verify the whole CLI suite is green
- [x] 11.5 Run `pnpm cli:build` so the global `catalyst` binary does not run a stale `dist/`; verify `packages/cli/dist` is newer than the template edits
- [x] 11.6 Defer a non-empty search in a `hasCustomFields` module (design D5b): add `deferSearch` to `WorkingStateMetadataOptions`/`WorkingStateMetadata` and `isSearchDeferred` to `parse-working-state.ts`; `resolveListWorkingState` sets `skipFetch` for a non-empty search; `useUrlWorkingState` reports `pending` and does the single refetch on `deferredMetadata` arrival also when only the search was deferred; the `hasCustomFields` resolver and list template pass `deferSearch: true` and a module without custom fields does not emit it; specs (`parse-working-state`, `resolve-list-working-state`, `use-url-working-state`) and `list-table-id-and-url-state.test.ts` written first and seen failing; verify they pass

## 12. Regeneration of the 68 generated lists (one BC per step, one commit per BC)

For every step: run `catalyst generate front module --name=<bc>/<module> --force` for each listed module, reconcile
every `.origin` file individually with `catalyst origin diff|accept|reject <path>` (never the subtree form), then check
`git status` for `<bc>.navigation.ts` and `<bc>-icons.providers.ts` and restore them if the regen rewrote them (they are
rewritten from a partial view with no `.origin`), then confirm `git diff --stat` shows only the `tableId`, the URL binding
and the resolver shape in the lists and resolvers, and run `pnpm --filter aurora-front build` (or the scoped type check) for
the touched BC. The module list of each BC comes from `ls frontend/src/app/domains/admin/apps/<bc>/*/features/*-list.component.ts`
minus the hand-written lists of group 13. Counts below were measured with `grep -rl au-column-toggle` over
`frontend/src/app` (72 app files: 68 generated, 4 hand-written).

- [x] 12.1 Regenerate `automation` (9 lists) and commit; verify each emitted `tableId` is `automation.<module>.list` and the type check passes
- [x] 12.2 Regenerate `business-partner-portal` (17 lists, includes the three `hasCustomFields: true` modules `legal-entity`, `purchase-invoice-header`, `purchase-invoice-position`) and commit; verify each `tableId` is `businessPartnerPortal.<module>.list` and the custom-field lists carry the deferred-prefix wiring
- [x] 12.3 Regenerate `common` (5 lists) and commit; verify `tableId`s and the type check
- [x] 12.4 Regenerate `fiscal` (3 lists) and commit; verify `tableId`s and the type check
- [x] 12.5 Regenerate `fixture` (3 lists, includes `custom-field-parent` and `custom-field-child` with `hasCustomFields: true`) and commit; verify `tableId`s and the deferred-prefix wiring
- [x] 12.6 Regenerate `hub` (1 list) and `northwind` (1 list) and commit; verify `tableId`s and the type check
- [x] 12.7 Regenerate `iam` (6 lists) and commit; verify `iam.tag.list` is emitted and the type check passes
- [x] 12.8 Regenerate `o-auth` (6 lists) and commit; verify `tableId`s and the type check
- [x] 12.9 Regenerate `reporting` (2 generated lists; the report viewer and the table widget are group 13) and commit; verify `tableId`s and the type check
- [x] 12.10 Regenerate `sap-integration` (5 lists) and commit; verify `tableId`s and the type check
- [x] 12.11 Regenerate `tools` (10 generated lists; `procedure` and `migration` are group 13) and commit; verify `tableId`s and the type check
- [x] 12.12 Verify the whole regeneration is complete: `grep -rL 'tableId' $(grep -rl 'au-column-toggle' frontend/src/app --include='*.ts' | grep -v spec)` lists no file, and no `.origin` file is left behind (`git status --short | grep '\.origin'` is empty)

## 13. Hand-written lists

- [x] 13.1 Write the failing specs for the report viewer id: `reporting/report-viewer` builds `reporting.report.viewer.<reportId>` from the loaded report record (not from the URL), two reports give two ids, and an id is never built before the record has loaded (extract the id builder as a pure function beside the component if the component cannot be unit-tested directly); verify it fails
- [x] 13.2 Edit `frontend/src/app/domains/admin/apps/reporting/report-viewer/report-viewer.component.ts` to pass `reporting.report.viewer.<reportId>` to `au-column-toggle`; edit `frontend/src/app/domains/admin/apps/reporting/widgets/table-report-widget.component.ts` to pass `reporting.report.widget` (three segments, permission stays derivable as `reporting.report.get`); neither binds the URL; verify the spec passes and both templates pass a non-empty `tableId` Outcome: the table widget mounts no `au-column-toggle` (it names it only in a comment), so it needs no id and was not edited.
- [x] 13.3 Edit `frontend/src/app/domains/admin/apps/tools/procedure/features/procedure-list.component.ts` and `procedure/data-access/procedure.resolvers.ts` by hand, following the generated pattern: `tableId` `tools.procedure.list`, metadata from `procedure.columns.ts`, `resolveListWorkingState` in the resolver, unified `{ pagination, workingState }` shape and `useUrlWorkingState` in the component; extend `procedure/procedure.columns.spec.ts`-adjacent specs only where logic is added (a resolver spec asserting the query built from `?page=2&size=20&sort=-name`); verify the scoped specs pass
- [x] 13.4 Do the same for `frontend/src/app/domains/admin/apps/tools/migration/features/migration-list.component.ts` and `migration/data-access/migration.resolvers.ts` with `tableId` `tools.migration.list`; verify the scoped specs pass
- [x] 13.6 Edit `frontend/src/app/domains/admin/apps/iam/account/data-access/account.resolvers.ts` by hand (excluded from generation by `blueprint/iam/account.module.yaml`): `accountListResolver` calls `resolveListWorkingState` and returns the unified `{ pagination, workingState }` shape, and `account-list.component.ts` passes that `workingState` as `resolved` to `useUrlWorkingState`; extend `account.resolvers.spec.ts` with a case asserting the query built from `?page=2&size=20&sort=-email`; verify the scoped specs pass
- [x] 13.5 Verify no hand-written list renders `au-column-toggle` without a `tableId`: the check of 12.12 passes for the four files, and no route-owning list that calls `useUrlWorkingState` has a resolver without `workingState`

## 14. Packager mirror

- [x] 14.1 Run `node scripts/packager/publish.mjs` so `packages/cli/src/templates/frontend/{application,packages}/` mirror the new framework files and templates (never edit them by hand); verify `git status` shows only mirror files under `packages/cli/src/templates/frontend/` and that a second run produces no diff (the `cli-template-drift-check` workflow would fail otherwise)
- [x] 14.2 Run `pnpm cli:test` again after the mirror refresh; verify the CLI suite is green

## 15. Documentation

- [x] 15.1 Document the `tableId` format (`<bc>.<module>.<variant>[.<dataKey>]`, camelCase, no URL dependency, permission derivation), the URL params (`search`, `sort`, `page`, `size`, `filter`, reserved `view`), the `filter` tree format and limits (2000 chars, 32 nodes, 256 chars per string, depth 2), the whole-filter-discard policy, the localStorage keys and the BREAKING loss of old column layouts in `frontend/.claude/skills/catalyst-data-table-management/SKILL.md`; verify the skill states the present behavior only and its examples match `parse-working-state.ts`
- [x] 15.2 Because `SKILL.md` changed, invoke `catalyst-update-skill-registry` and verify `.claude/skills/REGISTRY.md` reflects the skill

## 16. Integration and verification

- [x] 16.1 Run the full touched frontend scope: `pnpm --filter aurora-front test --include=src/@aurora/**/*.spec.ts --watch=false` plus the specs of the BC folders touched in groups 12-13, then `pnpm --filter aurora-front build`; verify all green with no budget error (`anyComponentStyle`)
- [x] 16.2 Run Prettier and the barrels lint over the diff from inside `frontend/` and `packages/cli/`; verify no deep import of `@aurora/components/data-table/lib/...` from app code and no new barrel layer
- [x] 16.3 Browser check in the worktree app (`pnpm dev` from the worktree root, open the printed frontend URL): deep link `/iam/tag?page=2&size=20&sort=-name` fetches that page first with no page-0 request; reload keeps search, sort, page and filter; sidebar re-entry restores the stored copy into the URL; `?filter=!!!` shows one notice and the URL loses `filter`; a custom-field filter deep link on a `business-partner-portal` list shows the loading state and never a wrong page; an embedded list leaves the URL untouched; two column layouts on one route persist independently; record the observations as evidence Evidence (2026-11-29, worktree app): deep link `/iam/tag?page=1&size=5&sort=-name` sent exactly one `IamPaginateTags` (offset 5, limit 5, name desc); a full reload with search, sort, size and filter kept all four (search box, sort arrow, 5 rows, Filters 1); sidebar re-entry with no params restored `sort=-name&page=1&size=5` and fetched offset 5; `?filter=!!!&search=a` showed one notice, dropped `filter` from the URL and kept `search`; on `legal-entity`, an unknown `customField.` filter was discarded with the notice and fetched once without the filter (no definitions exist, so no positive custom-field case); in the legal entity detail, typing in an embedded list left the URL unchanged and wrote no working-state key, and hiding a column in the contacts list changed only `au-data-table-state:businessPartnerPortal.legalEntityContact.list`.
- [x] 16.4 SPEC CONFORMITY verification, in FRESH context, NOT by the implementer, with a READ-ONLY verifier (Read/Grep/Glob plus Bash for scoped tests, never edits code): walk EVERY requirement and scenario of the four delta specs (`data-table-working-state`, `data-table-user-pinning`, `data-table-composables`, `frontend-module-generator`) and classify each as implemented, partial or missing, citing file:line and the covering test; checked boxes in this file are not evidence; send any partial or missing requirement back to implementation before 16.5
- [ ] 16.5 FINAL verification in FRESH context, NOT by the implementer: `judgment-day` (two blind judges, orchestrator verifies every severe finding, fix, one scoped re-judge), judging test quality too (for each new test, would it fail if the logic it covers were broken?), plus `/code-review high` because the diff touches `packages/`; fix verified findings before the pull request
- [ ] 16.6 Tick every acceptance criterion of Backlog task T-461 with its evidence before opening the pull request (`backlog task edit T-461 --check-ac <n>`), including the business-rules, manual and technical-documentation criteria, each with its outcome

## Workflow follow-up

- Open the pull request to `main` from branch `task/T-461` after 16.4-16.6 are satisfied (`superpowers:finishing-a-development-branch`).
- Archive the change with `/openspec-archive-change`, then run `/business-rules:promote` only if the proposal declares rule actions beyond `mantiene` (it declares none, so the outcome is `sin cambios`), and record the documentation outcome in the task's technical-documentation criterion, never here.
- The backend follow-up (unknown `where` or `order` column returns an internal server error instead of a 400) stays recorded under Open Questions of `design.md`; open a task only if someone trips over it.
