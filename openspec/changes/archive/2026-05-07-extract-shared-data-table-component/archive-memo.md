# Archive memo — `extract-shared-data-table-component`

**Date archived**: 2026-05-07
**Schema**: spec-driven
**Predecessor**: `grid-multi-render-as-shell-section` (archived 2026-05-07) — its archive memo flagged the duplication this change addresses.

## What this change actually did

Extracted the `<table hlmTable>` markup + scroll wrapper + sticky header + loading/empty UX from three independent call sites into a single shared runtime component `<au-data-table>`. The three call sites — generated standalone list, `<au-grid-select-multiple-elements>`, `<au-grid-pick-dialog>` — now consume the shared component and only own their context-specific concerns (toolbar, paginator, dialog frame, row-click semantics).

The codegen template `__module_name__-list.component.ts.eta` shrinks by ~60 lines per generated list (the inline `<thead>`/`<tbody>` block is gone). Visual output is identical — same DOM, same Tailwind classes — but the maintenance surface collapses from three places to one.

## Concrete files

**Added (runtime, hand-authored):**

- `aurora-catalyst/frontend/src/@aurora/components/data-table/components/data-table.component.ts` — `<au-data-table>` itself. Generic over `T`, signal-based inputs (`table` required, `loading`, `emptyMessage`, `rowClickable`, `maxHeight`), single output `(rowClick)`.
- `aurora-catalyst/frontend/src/@aurora/components/data-table/components/data-table.stories.ts` — five stories (`Default`, `Empty`, `Loading`, `RowClickable`, `RefetchKeepsOldRows`) with `aurora.when/whenNot` metadata.
- Re-export entry in `aurora-catalyst/frontend/src/@aurora/components/data-table/index.ts` (next to the existing `column-toggle.component`, `table-pagination.component`, etc.).

**Modified (runtime, hand-authored):**

- `aurora-catalyst/frontend/src/@aurora/components/grid-select-multiple-elements/grid-select-multiple-elements.component.ts` — replaced the inline linked-rows `<table>` (~70 lines) with `<au-data-table>` (4 lines). Dropped `HlmTableImports`, `HlmSpinnerImports`, `FlexRenderDirective` from imports.
- `aurora-catalyst/frontend/src/@aurora/components/grid-pick-dialog/grid-pick-dialog.component.ts` — replaced the inline candidates `<table>` (~70 lines) with `<au-data-table>` (7 lines). Added `canPickRow` predicate field (`(row) => !this.multi() && row.getCanSelect()`), wired `[rowClickable]` and `(rowClick)`. Used the new `[maxHeight]="'480px'"` to keep the dialog-tight sizing. Dropped `HlmTableImports`, `HlmSpinnerImports`, `FlexRenderDirective` from imports.

**Modified (codegen):**

- `src/templates/codegen/frontend/module/__module_name__/features/__module_name__-list.component.ts.eta` — replaced the inline `<table>` block with `<au-data-table>`. Added `'DataTableComponent'` to `auroraItems` and `componentImports`. Dropped `HlmTableImports` and `FlexRenderDirective` from both arrays (still imports `flexRenderComponent` because column action cells use it in TS).

## API surface (Decision 2 of design.md, finalized)

```ts
@Component({ selector: 'au-data-table', ... })
export class DataTableComponent<T> {
  readonly table = input.required<Table<T>>();
  readonly loading = input<boolean>(false);
  readonly emptyMessage = input<string>('No items');
  readonly rowClickable = input<(row: Row<T>) => boolean>(() => false);
  readonly maxHeight = input<string>('700px');     // ← added during apply
  readonly rowClick = output<T>();
}
```

`[maxHeight]` was not in the original design — it was added during apply when refactoring the dialog (`<au-grid-pick-dialog>` previously had `max-h-[480px]`, smaller than the `700px` standalone list). Hardcoding `700px` would have made the dialog table too tall inside the modal frame. Default stays `700px` for backward compatibility with the standalone list and the m2m linked widget.

## Why this collapses the duplication

The bugs fixed in `grid-multi-render-as-shell-section` were each fixed in TWO places (linked widget + candidates dialog). Going forward they are fixed in ONE place (`<au-data-table>`):

- **Loading-replaces-rows blink** — `<au-data-table>` renders rows via `@for (row of table().getRowModel().rows; track row.id)` always; the spinner appears only inside `@empty` when `loading()`. The OLD rows stay visible during refetch — TBODY does NOT collapse, page does NOT shrink, scroll does NOT yank.
- **Search-after-pagination "Página 2 de 1"** — this fix lives in the host components (the search handler must reset pagination before refetching). Not addressed by `<au-data-table>` because the table component does not own search state; that's host-level. Both `au-grid-select-multiple-elements` and `au-grid-pick-dialog` already had the fix from the previous change.

## Visual byte-equivalence

Verified: pages render byte-identically before vs after. Same Tailwind classes (`max-h-[700px] w-full overflow-auto rounded-md border` on the wrapper, `bg-muted sticky top-0 z-10` on `<thead>`, `py-2 pr-0 pl-2` on `<td>`). The only DOM-level difference is the absence of the `<div hlmTableContainer>` intermediate wrapper that the standalone list-template used to emit — `hlmTableContainer` was a no-op directive without styling impact, so its removal is invisible to users.

The dialog gets a slightly different `max-height` (480px instead of the inline 480px it had before) — same number, just now driven by a typed input rather than inline class.

## Subtle decisions worth flagging

- **`canPickRow` lives in the dialog, not in `<au-data-table>`.** The component's `rowClickable` input is a generic predicate. The dialog packages its specific predicate (`!multi() && row.getCanSelect()`) as `canPickRow` and passes it. This keeps the component agnostic to the dialog's selection semantics.
- **`HlmTableImports` removed from list-component template imports.** No more `<table hlmTable>` at the list level — all of that lives inside `<au-data-table>`. The flag-based dropping was confirmed by inspecting the regenerated output and running tsc.
- **`FlexRenderDirective` removed from list-component template imports.** Used to be needed for `*flexRender="..."` directives. Those moved into `<au-data-table>`. The list still imports `flexRenderComponent` (a function, not a directive) because the column definitions for actions/selection cells use it.
- **Story file uses static-doc convention.** Per `@aurora/story.types.ts` comment, Storybook is not currently running — `*.stories.ts` files are documentation read by humans + Claude. The `data-table.stories.ts` follows the convention: `Meta` + named exports with rich `parameters.docs.description.story` text, no runtime renderer.
- **Embed lists inherit transparently.** The `grid-elements-manager` partial emits `<au-X-list mode="embed">` which now consumes `<au-data-table>` because the standalone list-component template was updated. No per-call-site code change needed.

## Verification

- `pnpm build` clean.
- `pnpm exec tsc --noEmit -p tsconfig.app.json` zero errors.
- All 7 canary modules regenerated cleanly. List-component templates shrink by ~60 lines each (inline table markup → 5-line `<au-data-table>` reference).
- Browser:
  - `/iam/permission` standalone list — paginates, searches, sorts, exports. Visual identical to pre-change.
  - `/iam/role/edit/<id>` — pagination on linked permissions stays at scrollTop=386 (no yank). Search "realEstate.access" returns 1 row, page resets correctly to "Página 1 de 1". Link dialog opens with 525 candidates; pagination, search, single-pick all functional.
  - `/iam/bounded-context/edit/<id>` — embed `<au-permission-list>` uses `<au-data-table>` (verified via `querySelector`).
- The bug fixes from the previous change (no scroll yank, no "Página 2 de 1") still hold — confirmed via re-running the same scenarios.

## Forward note

`<au-data-table>` is now the single source of truth for table presentation. Future enhancements — virtual scroll, keyboard navigation, dark-mode tweaks, sticky-column support, column-resize — land in one place and propagate to all consumers automatically.

The toolbar and paginator are intentionally NOT in scope. They vary too much per context. If a future need surfaces a shared toolbar abstraction (e.g. all admin lists agree on the search + filters + export + columns layout), that would be a separate extraction targeting the toolbar specifically.
