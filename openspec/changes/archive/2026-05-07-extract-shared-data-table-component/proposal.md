## Why

The standalone list-component (`<au-X-list>`, generated from `__module_name__-list.component.ts.eta`), the `grid-select-multiple-elements` widget (`au-grid-select-multiple-elements`), and the candidate-picker dialog (`au-grid-pick-dialog`) all reimplement the same `<table hlmTable>` markup independently. The standalone path matured first and converged on the right behavior (loading-keeps-old-rows, scroll wrapper with `max-h-[700px] + overflow-auto`, sticky header). The two manager-pattern widgets diverged from that baseline and accumulated the bugs the standalone path had already fixed:

- TBODY collapsed during refetch because rows were replaced with a spinner row → page-scroll yanked to top (fixed in `grid-multi-render-as-shell-section`).
- Search after pagination kept `pageIndex=N` → server returned 0 rows for "page N of 1" (fixed in `grid-multi-render-as-shell-section`).

Both fixes had to be applied in two places (linked widget + candidates dialog). They are gone, but the structural cost remains: any future improvement to the standalone list table — keyboard navigation, virtual scroll, sticky toolbar, dark-mode tweaks — would need the same triple touch.

This change extracts the shared `<table>` markup into a reusable runtime component `<au-data-table>` and refactors the three call sites to consume it. After this change, table presentation is a single component; only the toolbar and pagination remain composed by each host.

## What Changes

- **NEW runtime component** `<au-data-table>` at `aurora-catalyst/frontend/src/@aurora/components/data-table/data-table.component.ts`. Encapsulates the `<table hlmTable>` + `max-h-[700px] overflow-auto` scroll wrapper + sticky header + loading/empty UX.
- **NEW story** `data-table.stories.ts` covering: standard render, empty state, loading-with-no-data state, row-click variant.
- **REFACTOR `au-grid-select-multiple-elements`** to consume `<au-data-table>` for its linked-rows table. Removes the inline `<thead>`/`<tbody>` markup. The toolbar (search + Link/Unlink-selected buttons) and pagination stay composed at the widget level.
- **REFACTOR `au-grid-pick-dialog`** to consume `<au-data-table>` for the candidates table. Same removal of inline markup; the dialog frame, search box, and footer buttons stay at the host level. Row-click semantics (single-select picks immediately) wired via `(rowClick)` output + `[rowClickable]` predicate input.
- **BREAKING (codegen output)**: `__module_name__-list.component.ts.eta` no longer emits the inline `<div class="max-h-[700px]"><div hlmTableContainer><table hlmTable>...</table></div></div>` block. Instead emits `<au-data-table [table]="paginated.table" [loading]="paginated.loading()" [emptyMessage]="t('...NoXFound')" />`. List components regenerate with shorter templates; visual output is byte-identical for end users (same DOM, same Tailwind classes — just hoisted into a component).
- All other list/widget concerns (toolbar, paginator `<au-table-pagination>`, row selection columns injected via `flexRenderComponent`) remain unchanged at the host level.

## Capabilities

### New Capabilities

<!-- None. <au-data-table> is runtime infrastructure under @aurora/components, not a codegen capability. -->

### Modified Capabilities

- `frontend-module-generator`: the list-component template emits `<au-data-table>` instead of inline `<table hlmTable>` + scroll wrapper. The shape of the surrounding toolbar/paginator emission is unchanged.

## Impact

- **Files modified (codegen)**:
  - `src/templates/codegen/frontend/module/__module_name__/features/__module_name__-list.component.ts.eta` — replaces the inline table markup with `<au-data-table>`. Imports `DataTableComponent` from `@aurora` (added via `it.gen.importManager`). The `hlmTableContainer` import becomes unnecessary at the list level (moved into the new component).
- **Files added (runtime, hand-authored, NOT codegen output)**:
  - `aurora-catalyst/frontend/src/@aurora/components/data-table/data-table.component.ts`
  - `aurora-catalyst/frontend/src/@aurora/components/data-table/data-table.stories.ts`
  - public-API export entry in `aurora-catalyst/frontend/src/@aurora/components/index.ts` (or whichever barrel exposes `@aurora/components`).
- **Files modified (runtime, hand-authored)**:
  - `aurora-catalyst/frontend/src/@aurora/components/grid-select-multiple-elements/grid-select-multiple-elements.component.ts` — replaces inline linked-rows `<table>` with `<au-data-table>`.
  - `aurora-catalyst/frontend/src/@aurora/components/grid-pick-dialog/grid-pick-dialog.component.ts` — replaces inline candidates `<table>` with `<au-data-table>`. Row-click logic moves from inline `(click)` on `<tr>` to the `(rowClick)` output of `<au-data-table>` + `[rowClickable]` predicate.
- **Verification**:
  - Regenerate all canary aggregates (`iam/role`, `iam/permission`, `iam/bounded-context`, `iam/tag`, `iam/tenant`, `iam/user`, `iam/account`). Compare visually against pre-change screenshots — should be byte-identical to the user. List templates shrink (less inline markup).
  - `pnpm exec tsc --noEmit -p tsconfig.app.json` zero errors.
  - Browser: paginate, search, sort on each list/widget. Confirm previous bug fixes (no scroll yank on page-change, no "Página 2 de 1" on search) still hold. Confirm row-click in the dialog still picks single permissions.
- **Out of scope**:
  - The toolbar (search + filters + export + column-toggle) is NOT extracted in this change. It varies too much by context (standalone vs widget vs dialog).
  - The paginator (`<au-table-pagination>`) is already a shared component; not touched here.
  - Selection / row-actions columns injected via `flexRenderComponent` (e.g. `RowSelection`, `HeadSelection`, `GridManagerRowActionsCell`) are unchanged. They flow into `<au-data-table>` via TanStack columns transparently.
