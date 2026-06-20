## Context

The widget dashboard renders through `AuDashboardGrid` — a facade over the **vanilla Gridstack v12.6 core**, driven manually outside Angular's zone (the project is zoneless; the Angular wrapper and angular-gridster2 both broke under it). `initGrid()` builds a `GridStackOptions` object with `column: 12` and **no `columnOpts`**, with an explicit code comment that this preserves the previous fixed-grid feel at all widths. That is the root cause of the unusable narrow layout.

Layout persistence: `dashboard.component.ts` keeps `items()` (12-column geometry) and saves via `buildSavePayload(items(), …)`. `items()` is mutated **only** on the terminal `dragstop` / `resizestop` events emitted by the grid. Edit mode is a boolean input that toggles `grid.setStatic()`.

Gridstack v12 exposes a native responsive API (verified against the installed `gridstack/dist/types.d.ts`):

```
columnOpts?: Responsive {
  breakpoints?: { w: number /* max grid width px */, c: number /* columns */, layout? }[]
  breakpointForWindow?: boolean   // default false = measured against the GRID, not the window
  layout?: 'moveScale' | 'scale' | 'list' | 'compact' | ...
}
```

Because 6 and 1 are both ≤ the 12-column max, Gridstack computes the element widths inline; no extra static column CSS is required.

## Goals / Non-Goals

**Goals:**
- Reflow the grid to 12 / 6 / 1 columns by grid width so widgets stay usable on tablet and phone.
- Keep the persisted layout authored only in 12-column terms (no corruption from responsive collapse).
- Zero changes to the widget contract, data sources, tile chrome, or save payload.

**Non-Goals:**
- Per-widget custom spans per breakpoint (proportional scaling is accepted instead of forcing every widget to a uniform span).
- Reducing `cellHeight` on mobile (a tall chart staying tall is acceptable; revisit as polish later).
- Editing the layout on tablet/phone (deliberately gated to desktop).
- Touching the separate HUB app-launcher dashboard (`hub-dashboard`), which already reflows on its own.

## Decisions

### D1 — Use Gridstack's native `columnOpts.breakpoints` (not per-widget span logic)
Add to the `initGrid()` options:
```ts
columnOpts: {
  breakpointForWindow: false,                 // measure the grid, not the window
  layout: 'moveScale',
  breakpoints: [
    { w: 768, c: 6 },                          // ≤768px → 6 columns (tablet)
    { w: 480, c: 1, layout: 'list' },          // ≤480px → 1 column, vertical list (phone)
  ],
}
```
Above 768px the default `column: 12` applies. **Why:** it is the engine's purpose-built mechanism — minimal code, handles relayout and the per-column-count layout cache for free. Alternative considered: detecting breakpoints in Angular and rewriting each widget's `w` — rejected as redundant, fragile, and in conflict with Gridstack's own layout state and the save model.

### D2 — Phone uses `layout: 'list'`, general uses `moveScale`
`list` stacks widgets full-width in order, ignoring x — the cleanest phone result. `moveScale` (tablet/general) scales x and w proportionally. **Why:** matches the "phone = everything full width, stacked" intent without relying on proportional rounding at c=1.

### D3 — Gate editing to desktop width
Editing must be unavailable below the tablet breakpoint. The grid is the only component that knows its rendered width, so it observes its width and exposes an "editing allowed" signal; effective edit state = `editMode() && isDesktopWidth`. `applyEditMode()` already calls `grid.setStatic(!edit)`; it will use the effective state. The page's edit affordances (Save / Edit toggle, add-widget) also key off the same desktop condition. **Why:** drag/resize emit terminal events that update `items()` in the *current* column space; at 6 or 1 columns those coordinates are not 12-column geometry and would corrupt the saved layout. Gating editing to desktop is simpler and safer than trying to translate collapsed geometry back to 12 columns on save.

### D4 — Reuse a single source of truth for breakpoint widths
The tablet (768) and phone (480) thresholds live as named constants beside the existing `GRID_COLUMNS` / `CELL_HEIGHT` constants, shared by the `columnOpts` config and the desktop-gate width check, so the two never drift.

## Risks / Trade-offs

- **[Editing geometry saved in collapsed column space corrupts the layout]** → Mitigated by D3: editing is impossible below desktop, so `dragstop`/`resizestop` only ever fire in 12-column space.
- **[Width-observer churn under zoneless]** → The width check runs outside Angular's zone (consistent with how the grid already manages Gridstack) and only flips a boolean at a threshold crossing; no per-frame Angular work.
- **[`moveScale` rounding at tablet makes some widgets look odd]** → Accepted (Non-Goal: uniform spans). If a specific widget reads poorly, its desktop span/min-span can be tuned later without touching this mechanism.
- **[Gridstack restores the 12-col layout from its cache on returning to desktop]** → This is the desired behavior and is what protects persistence; verified conceptually against the v12 API, to be confirmed in browser at the three widths.

## Migration Plan

Additive and runtime-only: no data migration, no payload change. Rollback = remove `columnOpts` and the desktop-gate, reverting to the current fixed-12 behavior. Persisted layouts are untouched and remain valid.

## Open Questions

- Confirm in-browser that returning desktop → tablet → desktop restores the exact 12-column layout (Gridstack cache behavior) rather than a recompacted one.
- Final breakpoint values (768 / 480) — these are the working defaults; adjust if the team prefers aligning with the project's Tailwind breakpoints.
