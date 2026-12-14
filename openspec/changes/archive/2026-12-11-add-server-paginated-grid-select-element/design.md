# Design

## Context

See `proposal.md` (Why) for the motivation. Measured state the approach builds on:

- `GridSelectElement` (`frontend/src/@aurora/components/grid-select-element/grid-select-element.component.ts`): inputs `:172-184` (`value` model, `options`, `columns`, `displayWith` defaulting to `e => e.id`), a hand-rolled `<table>` `:82-161`, `useDataTable({ data: options })` with no manual pagination `:225-230`, `searchChange` that only re-emits `:237-239`, label resolved from `options()` `:214-223`.
- `GridPickDialog` (`frontend/src/@aurora/components/grid-pick-dialog/grid-pick-dialog.component.ts`): presentational, inputs `:120-133`, outputs `:135-137`. It binds TanStack through `useDataTable` with `manualSorting`/`manualPagination` `:168-179`; it does NOT use `usePaginatedDataTable`, contrary to `openspec/specs/relationship-components/spec.md:10,44,204`. Single-pick emits only the id `:224-229`; `emitStateChange` hardcodes `filter: null` `:245-252`; it clears selection and search on close `:206-212`.
- `GridSelectMultipleElements` composes the pick dialog for candidates. Its hosts wire a `usePaginatedDataTable` per candidates table and a `setCandidatesState` that sets the atoms and refetches once (`frontend/src/app/domains/admin/apps/iam/role/features/role-detail.component.ts:222-256`, generated): the pattern the new host copies.
- `usePaginatedDataTable` (`frontend/src/@aurora/composables/presets/use-paginated-data-table.ts:123-283`) builds `where`/`order`/`offset`/`limit`/`relations` from the atoms and never touches the URL (`:90`). `useGraphqlList` composes `useGraphqlPaginate` (`frontend/src/@aurora/composables/presets/use-graphql-list.ts:18`).
- Search: `usePaginatedDataTable` compiles the search with `buildSearchWhere(search.value(), searchableColumnIds)` (`use-paginated-data-table.ts:163-167`). `buildSearchWhere` emits an `or` of `iLike` terms (`frontend/src/@aurora/components/data-table/lib/build-search-where.ts:37-50`), and each dot-path column id becomes a nested relation condition through `nestWhereCondition` (`build-search-where.ts:57`, `lib/nested-column.ts:22-31`): `boundedContext.name` → `{ boundedContext: { name: { iLike } } }`. `getSearchableColumnIds` keeps every column with `searchable: true` (`lib/column-helpers.ts:114-118`).
- Generator: the partial `packages/cli/src/templates/codegen/partials/relationships/grid-select-element.eta:1-32` binds `[options]`/`[columns]` and no `displayWith`. The form declares `<rel>Options`/`<rel>Columns` (`__module_name__-form.component.ts.eta:146-149,584-590`). The owners of that data are the detail shell (`__module_name__-detail.component.ts.eta:676-682,697-708`, bound in `partials/form/view-frame.eta:189-203` and `view-frame-tabbed.eta:176`) and, in dialog mode, the list component (`__module_name__-list.component.ts.eta:723-737`, bound in `partials/form/dialog-frame.eta:75-95,125-136,170-180`). The embed branch loads sync options with `queryGet` on init (`__module_name__-list.component.ts.eta:1027-1040`). The resolver pre-loads the WHOLE target with `queryGet` because the widget is in `RELATIONAL_TYPES` but not in `ASYNC_RELATIONAL_TYPES` (`__module_name__.resolvers.ts.eta:20-35,262-291`).
- The target's standalone columns carry the `searchable` flag. A FK column of the target is searchable when the related display field is text (`packages/cli/src/templates/codegen/frontend/module/__module_name__/__module_name__.columns.ts.eta:178-182`), so the picker's search reaches relation columns with no extra wiring.
- Footer count (AC #10): `au-table-pagination` prints `table().getSelectedRowModel().rows.length` (`frontend/src/@aurora/components/data-table/components/table-pagination.component.ts:46`), which holds only the loaded page. The pick dialog keeps the selection of every page in its selection atom and its Apply button reads `selection.ids().size` (`grid-pick-dialog.component.ts:189`). Only two components keep a cross-page selection (`getRowId`): `grid-pick-dialog` (`:183`) and `grid-select-multiple-elements` (`:208`); generated lists pass no `getRowId`, so their selection is per page and their footer is right.
- Labels (AC #10): the pick dialog defaults are English literals (`:127-130`); `grid-select-multiple-elements` forwards only `searchPlaceholder`, so «Cancel» and «Add selected» always render in English. The root keys `Cancel` and `SearchPlaceholder` exist in `frontend/public/i18n/{en,es}.json`; `AddSelected` does not. `au-table-pagination` already translates its own text with root keys through `*transloco`.
- Clear (AC #9): `search-select` has the opt-in `showClear` input for nullable relations (`search-select.component.ts:71`); no partial binds it today. The CLI reads «required» as `nullable === false` (`isRequired` in every relationship partial, `grid-select-element.eta:16`), so «nullable» is its complement.
- Usage: `grid-select-element` has 0 consumers (repo blueprint, iag7, tradichem). CLI fixtures declaring the widget: `packages/cli/test/codegen/frontend/__fixtures__/blueprint/iam/bounded-context.module.yaml:29` (target `iam/permission`, no FK) and the partial test `packages/cli/test/codegen/frontend/required-marker.test.ts:290`.

### Measured diff against the previous Aurora component (AC #1)

Source: `/Users/carlos/Projects/aurora-old/aurora-front/src/@aurora/components/grid-select-element/grid-select-element.component.ts` (137 lines, empty template, opens a `MatDialog` hosting the full `au-grid` through `grid-dialog/`), its `directives/`, and `grid/grid/grid.component.ts:45-107`. The old single-select variant had no real consumer; only its GSME sibling was used (`role-detail`, `message-detail`).

| Old feature (old file:line) | Decision | Reason |
| --- | --- | --- |
| Server pagination: host feeds `gridData`, dialog forwards `stateChange` (`:26-37,85-90`) | Adopted | `data` input + `stateChange` output over `au-grid-pick-dialog`; the host owns `usePaginatedDataTable`. |
| Sort (inside `stateChange`) | Adopted | Carried in `ServerTableState.sorting`. |
| Search (`search` output, `:100-104`) | Adopted | Debounced search carried in `ServerTableState.search`, compiled by the host over the target's searchable columns. |
| Column filters (`columnFiltersChange`, filters dialog, `grid.component.ts:90,98`) | Discarded | Owner decision. The filter builder opens in an `hlm-sheet` over the pick dialog, which in `detailMode: dialog` already sits over the form dialog: three stacked layers, unmeasured. No measured need for column filters to pick one record, and the search already reaches relation columns (golden rule 3). |
| Initial state / selected rows (`gridState`, `selectedRows`, `:19-22`) | Adopted, reduced | Single-pick needs only the selected entity: `selected` input labels it. Restoring a previous working state on reopen is discarded: the dialog opens clean, as GSME already does. |
| Trigger | Added (did not exist) | The old component had an empty template; the host had to call `openDialog()`. |
| Export (`hasExportButton`, `exportData`, `grid.component.ts:56,100`) | Discarded | A picker selects one record; exporting the candidate list is a list concern, available on the target's own list. No measured need. |
| Column config UI (`columnsConfig`, `originColumnsConfig`, `columnsConfigChange`, `:20-21,106-110`) | Discarded | Visibility/order of a picker's columns is declared by the target's standalone columns; no measured need for a per-user layout here. |
| Actions menu (`action` output, `:112-116`) | Discarded | Row click IS the action in single-pick; the old component even routed `selectedCheckboxRowModelChange` into `action` (`:118-122`). |
| Cell/header template directives (`directives/`, `:47-51`) | Discarded | `DataTableColumnDef.cell`/`header` already render custom content (text, HTML, components) through flexRender. |
| Open/close hooks (`dialogOpen`, `dialogClose`, `:124-130`) | Discarded | The only measured need for "open" is fetching the first page, which the component signals through `stateChange` on open. |

## Goals / Non-Goals

**Goals:**
- A server-paginated, sortable, searchable picker for `grid-select-element`, built on the existing `grid-pick-dialog` without changing its behavior.
- Generated hosts wire it in the component that already owns the form's data, in every `detailMode`.
- A nullable value can be cleared (AC #9).
- The pick dialog footer and default labels are right for every consumer of the dialog (AC #10).

**Non-Goals:**
- Per-column filters in the picker (owner decision, see the AC #1 table).
- Any change to `grid-select-multiple-elements` (AC #5: unchanged; it already pages, sorts and searches through its host, and this change needs nothing from it).
- URL or session persistence of the picker state; saved views; export; column layout.
- Searching the picker by a property not declared searchable in the target's standalone columns.

## Decisions

### D1 — Presentational component, host owns the data (owner-confirmed)

`grid-select-element` becomes a trigger button plus `au-grid-pick-dialog` with `multi=false`; its `<table>` and its `useDataTable` go. `au-grid-pick-dialog` keeps its behavior: it already pages, sorts and searches in manual mode, and `stateChange` keeps `filter: null`. The generated host composes `useGraphqlList(<TARGET>_LIST_CONFIG)` + `usePaginatedDataTable` with in-memory state, the same pattern as the GSME hosts.

Rejected — B: the component receives a `paginate` function and owns `usePaginatedDataTable`. Two patterns for one problem, and the dialog stops being presentational.

### D2 — Label from the record (owner-confirmed)

`grid-select-element` joins `getLinkedLabelRelations` (`packages/cli/src/generator/domain/cross-schema-resolver.ts:270-283`) as a widget that labels from the record, so `with<Mod>LinkedLabels` reloads the linked value by id when the target's display field holds relation paths. The record itself carries the linked entity: the record query adds `<rel>: true` to its `constraint.relations` (detail and i18n-new resolvers, and `fetchForEdit` in dialog mode), as it already does for the many-to-many keys, because the backend loads only the relations the constraint names; the GraphQL selection block (`__module_name__.graphql.ts.eta:142-170`) alone returns `null` (measured in the browser on `fixture/relation-host-view` and `relation-host-dialog`, owner decision 2026-12-11, option A). With a flat display field no reload follows; the reload by id covers only relation-path labels.

Rejected — B: always reload the linked value by id, flat display fields included. One extra query per record load for data the record query can carry. The component gains `selected` and keeps the picked row; the template binds `[selected]="initial()?.<rel>"` and `[displayWith]="<rel>DisplayWith"`, a form function built with `expandDisplayFieldTemplate` (`frontend/src/@aurora/lib/expand-display-field-template.ts:22`) and the template from `getTargetDisplayFieldTemplate`.

Rejected: the component fetches the entity by id (extra query, makes it stateful).

### D3 — Where the host wiring lives per `detailMode`

The picker lives wherever `<rel>Options`/`<rel>Columns` live today, so no new owner appears:

| Mode | Owner | Bound in |
| --- | --- | --- |
| `view` | detail shell (replaces `:676-682`) | `view-frame.eta` and `view-frame-tabbed.eta` |
| `dialog`, standalone form | list component (replaces `:734-737`) | `dialog-frame.eta` (both non-embed branches) |
| `dialog`, embed form (`*-form-embed`) | list component, same picker | `dialog-frame.eta` embed branch |

Per property the owner emits one bundle, `<rel>Picker = { table, setState }`: `table` is the `usePaginatedDataTable` over `<rel>List.paginate` with `getSearchableColumnIds(<rel>Columns)`; `setState(state)` sets the sort, pagination and search atoms and calls `refetch()` once, the shape of the GSME `setCandidatesState` (`role-detail.component.ts:250-256`). The frame binds `[<rel>Data]="<rel>Picker.table.data()"`, `[<rel>Loading]="<rel>Picker.table.loading()"`, `[<rel>Columns]="<rel>Columns"`, `(<rel>StateChange)="<rel>Picker.setState($event)"`.

Form contract (form and form-embed): inputs `<rel>Data`, `<rel>Loading`, `<rel>Columns`; output `<rel>StateChange`; protected `<rel>DisplayWith`. `<rel>Options` disappears for this widget. The embed parent FK keeps its current exclusion (`it.filters.getEmbedParentFkProperty`).

The embed init loader (`:1027-1040`) and the dialog-mode `dataResolved.<rel>Options` exclude the widget; the dialog-mode linked-label keys (`__module_name__-list.component.ts.eta:128-139`) include its to-one key, because in the dialog the widget labels from `dialogInitial()`.

### D4 — First page is requested when the dialog opens

`grid-select-element` forwards `stateChange` only while open and emits the initial state (page 0, empty search, no filter) on open. Alternative: fetch at form init like GSME `init()`. Rejected: one query per picker on every form load, for a dialog the user may never open. The pick dialog keeps its own emission behavior, so GSME is unchanged.

### D5 — The picked row comes from the current page at click time

The pick dialog emits only ids in single mode (`:224-229`). A clicked row is on the current page by construction, so `grid-select-element` reads it from `data().rows` when `linkRequested([id])` arrives and stores it. No new output on the pick dialog.

### D6 — Search covers relation columns; no column filters

The host compiles the search with `buildSearchWhere` over `getSearchableColumnIds(<rel>Columns)` (Context, Search bullet), so every target column declared searchable, relation columns included, reaches the query as a nested `iLike`. No filter UI, no relation filter source, no filter state.

### D7 — Query shape of the picker

`relations` = `getRelationsNode(<rel>Columns)` merged with the target's display-field relations (`getTargetDisplayFieldRelations`), so the columns render and a picked row labels fully. Page size `DEFAULT_PAGE_SIZE` (10). The target must expose `paginate`; a target that excludes it fails type-checking at `LIST_CONFIG.queryPagination`, the same visible failure the async widgets and GSME already have.

### D8 — Harness rules

HR-PORTS-001: the components keep importing only `@aurora` internals; every app symbol arrives from the generated host. HR-BARRELS-005 admits the target's module barrel and its public data-access sub-barrel. The resolvers and the dialog-mode list host import the target's `LIST_CONFIG` from the data-access sub-barrel, as `listConfigPath` already computes (`__module_name__.resolvers.ts.eta:52-63`); the view-mode detail host imports it from the module barrel, as the main-spec scenario "detail component imports target columns and list-config via the module barrel" requires. Both hosts skip a name another import block already brought in, so a self-referential picker, or an async selector and a picker over the same target, import it once.

### D9 — Test strategy and runners

- Frontend (Vitest through Angular): `pnpm --filter aurora-front test --include='src/@aurora/components/grid-*/**/*.spec.ts' --watch=false`. Component specs for `grid-select-element` (open emits page 0, nothing while closed, pick, label sources, `stateChange` propagation); the existing `grid-pick-dialog` and GSME specs stay green untouched. One host-integration spec (`grid-select-element.host.spec.ts`) wires the component to `usePaginatedDataTable` with a stubbed `paginate` spy, the generated shape: next page → `offset: 10, limit: 10` (AC #2); search → `offset: 0` and a `where` with the `or` of `iLike` terms, a relation column nested (AC #3). Each must fail when its request is not made.
- Generator (mocha): `pnpm --dir packages/cli install` once per worktree, then scoped runs from `packages/cli`: `OCLIF_TEST_ROOT="$(pwd)" npx mocha --forbid-only test/codegen/frontend/<file>.test.ts`; full suite `pnpm cli:test`. Fixtures: the existing `iam/bounded-context` (target `iam/permission`); a new view-mode and a new dialog+embed consumer; `dotted-target` for the relation-path label reload. Rendered output is type-checked with `test/helpers/typecheck-rendered-frontend.ts`. Generated files are never TDD'd; the templates are.

### D10 — Stacked dialogs

`@spartan-ng/brain` is 1.10.1 (`frontend/package.json:38`); the stacked-dialog patch was dropped because upstream fixed it in 1.9.0 (commit `829f23521`), and two stacked dialogs (Escape and outside click close only the top one) are covered by `string-list.component.spec.ts:863-914`. Without column filters, `detailMode: dialog` stacks exactly two dialogs (form dialog → pick dialog), the measured case. The browser check runs on `fixture/relation-host-dialog` (P9).

### D11 — Clear a nullable value with `showClear`

`grid-select-element` gains `showClear` (`booleanAttribute`, default `false`), the same name and meaning as `search-select`. With `showClear` and a non-null `value`, the trigger shows a clear button that sets `value` to `null` without opening the dialog; `disabled` hides it. The partial emits `showClear` when `it.property.nullable !== false`, the complement of `isRequired`, so a `nullable: false` relation gets no clear control. The form needs no change: the Signal Forms field receives `null` through the model and the save payload carries it.

### D12 — Footer counts the cross-page selection (owner-confirmed, option A)

`au-table-pagination` gains an optional input `selectedCount: number | undefined`; when it is unset the footer keeps `getSelectedRowModel().rows.length`, so its other consumers do not change. `grid-pick-dialog` binds `[selectedCount]="selectedCount()"`, the number its Apply button already shows. The component that keeps a cross-page selection declares it (golden rule 1).

Rejected — B: `useDataTable` publishes its selection atom in the table `meta` and the footer reads it. It fixes every consumer with no binding, but it changes a framework composable for two components.

### Owner-confirmed defaults (2026-12-10)

- **P1 — No new YAML keys.** The dialog's columns are `get<Target>StandaloneColumns`; their `searchable` flags, declared by the target's YAML, drive the search (relation columns included); no column filters; page size is `DEFAULT_PAGE_SIZE`. The consumer YAML declares only `widget.type: grid-select-element` and `relationship`. Reason: golden rule 1 — this uses what the target declares and infers nothing. This is the AC #4 record of what the YAML declares.
- **P2 — Selector rename `aurora-grid-select-element` → `au-grid-select-element`.** Reason: consistency with `au-grid-pick-dialog` and `au-grid-select-multiple-elements`; 0 consumers measured.
- **P3 — `grid-pick-dialog` keeps its data and pick behavior** (AC #5): its JSDoc, stories text and spec requirement are corrected to the real data contract (it never used `usePaginatedDataTable`). Reason: single-pick, page, sort and search already exist (`:224-229`, `:168-179`, `:186-193`). Its only behavior changes are the AC #10 footer count (D12) and translated default labels (P10).
- **P4 — `grid-select-multiple-elements` unchanged** (AC #5). Reason: it already pages, sorts and searches its candidates through its host; nothing in this change needs it to move. One spec sentence about its outer table ("consumes `usePaginatedDataTable`") is corrected inside the shared composition requirement, with no code change.
- **P5 — Drop the full-set `queryGet` option loader** for the widget in the resolvers (`:278-285`). Reason: the picker pages on demand; the full load is the defect.
- **P6 — Fix the stale skill docs.** `.claude/skills/catalyst-schema/front-presentation.md:1-34`, `SKILL.md:222-224` and `patterns-workflow.md:74-103` document `webComponent.type` + `displayFields`, which the CLI does not read (only `sheets/domain/types.ts:287` maps the legacy `webComponent` name to `widget.type`); `packages/cli/CLAUDE.md:247` describes `<rel>Options` for the grid types. They are rewritten to the real contract, with their monorepo template mirrors.
- **P9 — Browser proof through the `fixture` BC.** T-482 (PR #836, merged) added the widget to `fixture/relation-host-view` (`detailMode: view`, `blueprint/fixture/relation-host-view.module.yaml:83-97`) and `fixture/relation-host-dialog` (`detailMode: dialog`, `relation-host-dialog.module.yaml:85-99`), both `nullable: true` over `fixture/large-catalog-item`. Both modules are regenerated with the new CLI in this change (their generated forms bind the removed `[options]`), and the browser check runs on them: page, search, pick, label, clear. No YAML edit.
- **P10 — Translated default labels.** `grid-pick-dialog` keeps `applyLabel`, `cancelLabel` and `searchPlaceholder` as inputs, now `string | undefined` with no literal default; the template renders `label() ?? t('<RootKey>')` with the root keys `AddSelected` (new: «Add selected» / «Añadir seleccionados»), `Cancel` and `SearchPlaceholder`. Reason: the fix lives where the literal is born, so `grid-select-element` and `grid-select-multiple-elements` both get it with no new binding; `au-table-pagination` already translates its own text this way.

## Risks / Trade-offs

- [No column filters: a user cannot narrow by a non-searchable column (numbers, dates, enums)] → accepted by the owner; search covers every text column the target declares searchable, relation columns included. Revisit on a measured need.
- [Installed apps keep the old component API until `catalyst upgrade`, and a regenerated module needs the new component] → both arrive in the same CLI release; 0 measured consumers of the widget.
- [The two fixture modules carry generated code that binds the removed `[options]`] → they are regenerated in this change (P9) and the frontend build type-checks them.
- [Mirror drift between `frontend/src/@aurora/components/grid-*` and `packages/cli/src/templates/frontend/application/...`] → the packager regenerates them and a `diff -r` closes AC #6.

## Migration Plan

Ship in one CLI release. An application runs `catalyst upgrade` (component change) and `catalyst generate` on any module that declares the widget (new emission); no YAML change. Rollback is reverting the release: the YAML is untouched.

## Open Questions

None. P1–P6, P9 and P10 were confirmed by the owner on 2026-12-10.
