## Context

The shared data-table lives at `frontend/src/@aurora/components/data-table`. Today it can right-align a header (`meta.headerAlign === 'right'` is read by `data-table.component.ts`, which adds `text-right` to the `<th>`), but it has no component-level mechanism to align the CELL. Any caller needing an aligned cell has to hand-roll a custom renderer. The only place in the repo that aligns cells is the report viewer, which does it with a `<span class="block text-right">` markup hack inside `build-report-columns.ts`.

### The render fact that drives the whole design

A cell is rendered in two layers:

1. The `<td>` — owns sticky positioning, background, and truncation.
2. An inner `<div [innerHTML]="cellText">` — holds the string content.

This inner `<div>` is only rendered when the cell is a **string / data cell**. When a cell is a `flexRenderComponent` (BooleanCell, RowSelection/HeadSelection, action cells), flexRender does NOT render that inner `<div>`; the component's own DOM replaces it. Selection and action columns also carry NO `meta`.

Consequence: aligning via a class on the inner content `<div>`, driven by a column field, touches ONLY string/data cells. Component cells are untouched **by construction** — there is no inner `<div>` to receive the class, and no `align` on those columns to read.

`truncate`, `sticky`, and elastic sizing are orthogonal to `text-align`: they live on the `<td>` (or are width concerns), while alignment is a `text-align` concern on the content. Confirmed: no CSS collisions.

## Goals / Non-Goals

**Goals:**

- One column-level `align` property that moves the header AND the string cell together, so any listing inherits alignment without a bespoke cell renderer.
- The same shape as reports' `display.align`, so `display.align` maps 1:1 to `colDef.align`.
- Collapse the report viewer's markup hack onto the single mechanism, leaving one alignment path app-wide.

**Non-Goals:**

- No `center` alignment — the data-table has no mechanism for it and none is requested.
- No alignment of component-rendered cells (selection/actions/boolean); those self-manage their own layout.
- No removal of `meta.headerAlign` — it stays as a low-level, header-only escape hatch.
- No backend, API, or dependency changes. Presentation-only.

## Decisions

### D1 — `align` is a top-level field on `DataTableColumnDef`

Add `align?: 'left' | 'right'` as a first-class column property alongside `sticky`/`label`, NOT inside `meta`. No `center`.

- **Rationale**: `align` is a property the column author reasons about directly, the same way they reason about `sticky` — it deserves first-class placement, not burial in `meta`. It also makes reports' `display.align` map 1:1 to `colDef.align`.
- **Alternative considered**: put it in `meta.align` (symmetric with `meta.headerAlign`). Rejected — `meta` is the low-level bag; a public, author-facing property should be top-level, and the 1:1 mapping to `display.align` is cleaner.

### D2 — The component aligns the string cell via `text-right` on the inner content `<div>`

Add a protected `isCellRightAligned(cell)` that reads `colDef.align === 'right'`, and bind `[class.text-right]` on the inner `<div [innerHTML]>` — symmetric with how the header binds `[class.text-right]` on `<th>`. Only `'right'` produces a class; `'left'` is the default (no class).

- **Rationale**: mirrors the existing header pattern exactly, keeping the mental model consistent. Because component cells have no inner `<div>` and no `align`, they are unaffected by construction (see the render fact).
- **Alternative considered**: align on the `<td>` instead of the inner `<div>`. Rejected — the `<td>` is `display: table-cell`, where `text-align` on content is more reliably applied at the content wrapper, and the `<td>` already carries sticky/truncate/background concerns we do not want to entangle.

### D3 — The header reads the new field too

`isHeaderRightAligned` becomes `colDef.align === 'right' || meta.headerAlign === 'right'`.

- **Rationale**: the public `align` must move header + cell together (D2 handles the cell, D3 handles the header). Keeping the `|| meta.headerAlign` clause preserves the escape hatch (D5).

### D4 — Reports delegate to the mechanism; the span hack is deleted

In `build-report-columns.ts`:

- Set `colDef.align` from `display.align` instead of wrapping content in markup.
- DELETE `buildRightAlignedTextCell` — a right-aligned text column is now a plain text cell plus `colDef.align: 'right'`.
- `buildNumericCell` KEEPS `font-variant-numeric:tabular-nums` (a numeric style, not alignment) but DROPS `text-right` (the component aligns now).

`display.align` in `report-viewer.types.ts` stays `'left' | 'right'`, now routed to `colDef.align`.

- **Rationale**: one alignment mechanism app-wide; the report viewer stops carrying its own markup path. `report-column-display`'s spec-level requirement ("WHEN `display.align: 'right'` THEN right-aligns header and cell") stays TRUE — only the mechanism underneath changes, so no delta requirement is needed for it.

### D5 — `meta.headerAlign` survives as the low-level header-only escape hatch

After D4, nothing in the repo WRITES `meta.headerAlign` (only reports did, and they now use `colDef.align`). But the READ in `isHeaderRightAligned` stays.

- **Rationale**: it lets a caller align ONLY the header for the rare case where header≠cell (the cell handled by a bespoke renderer). It is the low-level override beneath the public `align`. Removing the read would break that escape hatch for no gain.

### D6 — Sortable headers align via SortButton `justify-end`, not the inner `<div>` (post-apply discovery)

Header alignment has two coexisting mechanisms, both driven by `colDef.align`:

1. **String/non-sortable headers** — `isHeaderRightAligned` adds `text-right` to the inner `<div>` that wraps the rendered string inside `*flexRender`.
2. **Sortable headers** — `applySortHeaders` forwards `col.align` into `flexRenderComponent(SortButton, { inputs: { label, align } })`. `SortButton` applies `[class.!justify-end]` on its own `<button>` element when `align === 'right'`, and `[class.!justify-start]` otherwise.

The two paths do not conflict: a sortable column renders `SortButton` via `flexRenderComponent`, which replaces the string slot entirely — the inner `<div>` path never fires for it. A non-sortable column uses a plain string header and the inner `<div>` path applies normally.

**Why `!justify-end` and not `text-right`?** `SortButton` is a flex container (`<button hlmBtn>` with Tailwind's default `justify-center`). `text-right` aligns text within a block/inline-block; it has no effect on flex-item distribution. The `!justify-end` important-prefix overrides `hlmBtn`'s `justify-center` default and pushes the label+icon pair to the right edge of the button.

**Why `applySortHeaders` and not `SortButton` directly?** `SortButton` is a dumb presentational component — it does not know its own column. `applySortHeaders` is the assembly point that has both the component class and the column definition, so it is the right place to forward column-level metadata.

This decision closes the gap where sortable headers did not right-align despite `colDef.align: 'right'` being set.

## Risks / Trade-offs

- **[Only string cells are component-alignable]** → By design. Component cells (selection/actions/boolean) self-manage their layout and are unreachable by `align`. This is the render fact, not a limitation to fix — documented so future authors do not expect `align` to move a component cell.
- **[Two ways to align the header exist (`align` and `meta.headerAlign`)]** → Intentional layering: `align` is the public, header+cell knob; `meta.headerAlign` is the low-level header-only escape hatch. `isHeaderRightAligned` ORs them, so they compose without conflict.
- **[CSS interaction with truncate/sticky/elastic]** → No conflict. These are `<td>`/width concerns; `text-align` is a content concern on the inner `<div>`. Confirmed orthogonal.
- **[Deleting `buildRightAlignedTextCell` changes report cell markup]** → Covered by updating `build-report-columns.spec.ts`: assert `colDef.align` is set and drop the `<span class="block text-right">` markup assertions, while keeping the numeric `tabular-nums` assertion.

### Scope of the change

Entirely inside `frontend/src/@aurora` (presentation). No cross-`@app`/cross-BC wiring, so HR-PORTS-001 and HR-BRIDGES-001 do not apply. No authentication/authorization, secrets, endpoints, uploads, or raw queries are touched — **no security surface**.

## Migration Plan

No data migration. Deploy is a normal frontend build. Rollback is a code revert; there is no persisted state or schema tied to this change. The only behavioral change visible to end users is that report columns and any future `align: 'right'` columns render right-aligned through the shared mechanism instead of bespoke markup — visually identical for existing report columns.

## Open Questions

None. The design is settled from the explore session.
