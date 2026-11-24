## Why

The runtime in `aurora-catalyst` consolidated list-component plumbing into a single composable preset, `usePaginatedDataTable<T>` (`@aurora/composables/presets/use-paginated-data-table.ts`), which encapsulates search, filters, sort, pagination, sort-aware refetch, AND-merge of constraints, and seed-from-resolver. The current generator template `__module_name__-list.component.ts.eta` still emits the pre-composable boilerplate (~110 LOC of manual `searchValue` / `columnFilters` / `pagination` signals plus a private `fetchData()` method) and imports symbols (`buildSearchWhere`, `buildFilterWhere`, `buildSortOrder`) that the runtime barrel no longer re-exports — so any regenerated module fails TypeScript compilation. This blocks task 7.1 of `spec-12-form-tabs-and-detail-ordering` (canary regen) and any future module emission.

## What Changes

- **BREAKING (codegen output)**: The `__module_name__-list.component.ts.eta` template is rewritten to emit the `usePaginatedDataTable` + `useAggregateShell`/`useGraphqlList` + `paginated.seed()` pattern that already runs in `aurora-catalyst` (`tag-list`, `permission-list`, `bounded-context-list`, `tenant-list`).
- The template stops emitting the manual `fetchData()` method, the `searchValue`, `columnFilters`, and `pagination` signals, and the `useDataTable` setup. These are absorbed by the composable.
- Template bindings are wired directly to the composable: `(search)="paginated.setSearch($event)"`, `(filtersChange)="paginated.setFilters($event)"`. The component no longer emits `onSearch` / `onFiltersChange` handler methods.
- The `containerClass` property is added, populated via `listContainerClass(mode)` so embed and standalone padding stay consistent.
- Resolver prefetch shifts from a `pagination` signal initial value to `paginated.seed(seed)` called inside the constructor.
- Conditional emission paths (5 axes — `detailMode`, `supportsEmbed`, `hasRelational`, `hasManyToOneFk`, `dialogNeedsAsyncSearch`) are preserved with the same observable behavior; only the underlying machinery changes.
- Imports updated: drop `buildFilterWhere`, `buildSearchWhere`, `buildSortOrder`, `useDataTable`, `Operator` (`@aurorajs.dev/core-common`), `type SortingState` (`@tanstack/angular-table`); add `usePaginatedDataTable`, `listContainerClass`. `getRelationIncludes`, `useAggregateShell`/`useGraphqlList`, `useAsyncSearchList`, `useBreadcrumbs`, `DEFAULT_PAGE_SIZE` are kept.
- Modules regenerated after this change will produce a diff in `*-list.component.ts`; hand-edited list components will trigger `.origin` review (consistent with the codegen continuous-maintenance philosophy).

## Capabilities

### New Capabilities

<!-- None — this change modifies an existing capability. -->

### Modified Capabilities

- `frontend-module-generator`: The list-component emission contract changes. The generator must emit a component that consumes `usePaginatedDataTable` from the runtime instead of inline search/filter/sort/pagination signals and a private `fetchData()` method. The condition matrix (dialog vs view, embed vs standalone, with/without relational fields, with/without many-to-one FK includes, with/without async-search relations) keeps the same observable behavior at the module level.

## Impact

- **Templates**: `src/templates/codegen/frontend/module/__module_name__/features/__module_name__-list.component.ts.eta` rewritten.
- **Generated code**: every `*-list.component.ts` regenerated changes. Hand-edited list components will trip `.origin` review.
- **Runtime contract**: depends on `usePaginatedDataTable` and `listContainerClass` exports from `@aurora` (already present in `aurora-catalyst`). No CLI runtime changes required — the CLI only emits text.
- **Unblocks**: `spec-12-form-tabs-and-detail-ordering` task 7.1 (canary regen). Without this change, regen produces TypeScript errors against the new runtime barrel.
- **Tests**: existing CLI unit tests (Mocha + Chai) are unaffected. Validation is via canary regen against `aurora-catalyst/backend/blueprint/` — covered by 4 representative modules (`tag` = dialog/no-FK, `permission` = dialog+embed+FK+rel, `bounded-context` = view/no-FK, `tenant` = TBD verify).
- **Out of scope**: spec-12 follow-up tasks 7.2/7.3/7.4 (UX smoke); SPEC-13 (`listSort` + `isListHidden`) which becomes parallelizable after spec-12 archive.
