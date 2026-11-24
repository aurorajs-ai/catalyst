# Design — Launchpad as a unified personalizable space

This document records the architectural decisions that were grounded during
explore and are LOCKED for implementation, each with its rationale and the
alternatives that were considered and rejected.

## Context

The committed baseline (`feat/launchpad-gridstack-reorder`) gives us:

- `AuDashboardGrid` — a facade over the vanilla gridstack 12.6.0 core (not the
  Angular wrapper, for zoneless compatibility) with three modes: `grid`, `dock`,
  `grid-fixed`. It owns the layout DOM and emits only on terminal events
  (`dragstop` / `resizestop`) plus a width observer.
- The launchpad renders favorites in a `dock` instance and all-apps in a
  `grid-fixed` instance, both editable, both fixed 1×1 tiles.
- Persistence is ORDER-only: `hubReorderApps(appIds[])` writes `sort = index` per
  pivot row; `hub-app-account` carries `isFavorite` + `sort` with a composite PK
  `(appId, accountId)`. This change REMOVES `sort` and `hubReorderApps`
  entirely — see Decisions 3 and 4.
- A clean precedent exists in `dashboard/layout`: `DashboardSaveMyLayout` does an
  account-scoped, IDOR-safe, capped, range-checked full-replace of items with
  `x/y/cols/rows`, guarded by the BR XOR-owner invariant.

The feature adds cross-group drag, free 2D placement with persisted `(x, y)`, and
keyboard a11y.

> **Note on the committed baseline vs the final frontend shape.** The baseline
> above (dock + grid-fixed) is what implementation STARTED from. During
> implementation the cross-group mechanism pivoted away from two connected grids
> to ONE unified canvas (see Decision 1 and Decision 1-REFUTED). The baseline's
> `dock`/`grid-fixed` split, scroll-fade, and connected-grid wiring are SUPERSEDED
> and to be removed; the final frontend is a single `AuDashboardGrid` canvas with
> a favorites band and a divider.

## Decision 1 — Unified single gridstack canvas (top favorites band + divider), NOT two connected grids

> **PIVOT (2026-06-25).** This decision was reversed mid-implementation. The
> original choice — "two connected gridstacks via `acceptWidgets`" — was
> EMPIRICALLY REFUTED on live gridstack instances. The refuted approach is kept
> below (Decision 1-REFUTED) as a recorded failed approach with its evidence. The
> CHOSEN frontend architecture is now the unified single canvas described here.
> The BACKEND is UNAFFECTED by this pivot (Decisions 3 and 4 stand unchanged): the
> save is still `saveMyLaunchpadLayout` with per-app `{ appId, isFavorite, x, y }`
> — `isFavorite` is now DERIVED from the tile's drop position relative to the
> divider instead of from a cross-grid transfer event.

**Decision.** Render favorites and all-apps as ONE `AuDashboardGrid` gridstack
instance spanning both zones — full width, 2D, uniform 1×1 tiles (reuse the
existing `hub-app-card`). A visual divider/label separates a TOP favorites band
(above) from the "all apps" area (below) within the same grid. A tile's
`isFavorite` is DERIVED from its drop position relative to the divider:

- dropped in the favorites band (above the divider row) → `isFavorite = true`;
- dropped below the divider → `isFavorite = false`.

Cross-zone "drag to favorite" therefore becomes a NATIVE intra-grid drag — one
grid, one engine, one drag gesture — which gives reliable drop placeholders and
drag effects for free. Group membership is computed in app code from the tile's
final `(x, y)` against the band boundary, then persisted.

**gridstack has no native region concept.** gridstack 12.6.0 offers no first-class
"sibling regions" inside one grid: `subGridOpts` / `subGridDynamic` describe
NESTED grids inside a single widget cell, not peer bands with different membership
semantics. So the favorites-band layout, the divider/label, and the
"group-from-position" derivation are ALL implemented in APP CODE (the launchpad
page + its helpers), layered on top of the unified grid. The grid stays a dumb 2D
canvas; the band semantics live above it.

**How `isFavorite` is derived + persisted.** On every terminal layout change
(pointer `dragstop`/`resizestop` or the keyboard commit), the launchpad reads the
live engine `(x, y)` of each tile, compares its position to the divider band to
derive `isFavorite`, and builds the `saveMyLaunchpadLayout` payload
(`{ appId, isFavorite, x, y }[]`). The backend contract is UNCHANGED — see
Decision 4. `isFavorite` is no longer toggled by a cross-grid transfer event; it
is a pure function of position at save time.

**Why (rationale for the pivot).** The two-grid `acceptWidgets` approach does not
work on live gridstack instances (see Decision 1-REFUTED for the empirical
evidence and root causes). A single grid sidesteps every one of those root causes:
there is no cross-grid transfer (so no source/destination event asymmetry, no
`managed` map to reconcile across grids, no missing landing cell), the move is an
ordinary intra-grid drag that gridstack fully supports with placeholders, and
persistence hangs off the grid's normal terminal events. The cost is hand-coded
band/divider/derivation logic — but that code is deterministic and testable,
whereas the refuted path depended on fragile, unsupported inter-grid behavior.

**TRADEOFF (accepted by the user).** The favorites HORIZONTAL single-row SCROLL
DOCK (with edge-fade) is DROPPED. Favorites are no longer a 1D horizontally
scrolling strip; they become the TOP rows (the favorites band) of the unified 2D
grid. We lose the dedicated dock affordance and its scroll/edge-fade polish in
exchange for a cross-zone gesture that actually works.

## Decision 1-REFUTED — Two connected gridstacks via `acceptWidgets` (FAILED APPROACH, kept for the record)

> **Status: REFUTED (2026-06-25).** This was the original Decision 1. It was
> implemented and then empirically refuted on live gridstack instances. It is
> retained here so the failure and its root causes are not re-litigated. The
> replacement is Decision 1 (unified canvas) above.

**What was tried.** Keep the committed `dock` (favorites) and `grid-fixed`
(all-apps) instances as two separate `AuDashboardGrid` components and wire
inter-grid drag using gridstack's `acceptWidgets` option plus its drag-transfer
events: the DESTINATION grid fires `dropped(event, previousNode, newNode)`; the
SOURCE grid fires `removed` followed by `change`. `AuDashboardGrid` gained an
`acceptWidgets` input and a `crossGridDrop` output; the `managed` id→element map
was reconciled across both grids as nodes transferred.

**Empirical refutation.** Cross-grid drag (favorites ↔ others) DOES NOT WORK even
with `acceptWidgets: true` on BOTH grids — verified directly on the live gridstack
instances; the user confirmed the drag is non-functional. Root causes:

1. **No free landing cell in the dock.** The favorites dock grid uses
   `column = itemCount`, which leaves NO empty cell for an incoming widget. With
   no free cell, gridstack shows no drop placeholder and refuses to place the
   dragged widget — the drop silently fails.
2. **Single-row ↔ 2D inter-grid drag is fragile.** Dragging between a 1D
   single-row grid and a 2D grid is brittle in gridstack 12.6.0; the transfer
   geometry/placeholder behavior is unreliable across these mismatched layout
   models.
3. **Persistence defect on cross-grid drop.** A prior fix wrongly deferred
   persistence to the grid's `layoutChange` / `dragstop` events. gridstack NEVER
   fires those on a CROSS-GRID drop: the SOURCE grid early-returns in
   `onEndMoving`, and the DESTINATION grid routes the node through `drop → dropped`
   — neither path reaches the `dragstop`/`layoutChange` the persistence was hung
   on. Result: even when a transfer appeared to happen, nothing was saved. TWO
   independent adversarial reviewers (`judgment-day`) confirmed this persistence
   defect.

**Why it was originally chosen (now invalidated).** The reasoning was that
`acceptWidgets` + transfer events is gridstack's first-class mechanism for "drag a
widget from grid A into grid B", letting the dock and the grid each keep their own
layout rules while gaining the cross-zone gesture "for free". The empirical
evidence above invalidates the "for free" premise: the gesture does not function
between a `column = itemCount` single-row dock and a 2D grid, and the chosen
persistence trigger never fires on the cross-grid drop path.

## Decision 2 — The unified canvas uses `float:true` (free 2D placement, gaps allowed)

> **Updated for the Decision 1 pivot.** This decision originally split behavior
> between an all-apps `grid-fixed` instance and a 1D favorites dock. With the
> unified single canvas there is ONE grid; `float:true` now applies to the whole
> canvas (both bands). Favorites are the top rows of the same 2D grid, not a 1D
> dock — so their position is also a real `(x, y)`, not an order-pinned `y = 0`.

**Decision.** Configure the unified `AuDashboardGrid` canvas with `float:true` so
a tile stays exactly where the account drops it, gaps included, in BOTH the
favorites band and the all-apps area. Persist the live engine `(x, y)` of every
tile through the SAME `saveMyLaunchpadLayout` save; `isFavorite` is derived from
the tile's `(x, y)` relative to the divider band (Decision 1). There is no
separate order field and no separate mutation — see Decisions 3 and 4.

**Why.** With uniform 1×1 tiles and `float:false`, gridstack compacts toward the
origin so the final position is purely a function of order — `(x, y)` would carry
no information a plain order index does not. The whole point of "persist the exact
position" only becomes meaningful under `float:true`, where the account can leave
a gap or place a tile in a specific cell and that choice survives. This is the KEY
enabling decision for requirement "free placement with gaps persisted": without
`float:true`, `(x, y)` collapses back to order — which is exactly why the removed
`sort` index was sufficient before and is NOT sufficient now. Free placement is
what justifies making `(x, y)` the single position state (Decision 3).

**Consequence.** Because positions can now have gaps and are not order-derived,
the reload path reads stored `(x, y)` directly into the grid items for the whole
unified canvas (both bands) instead of relying on row-major reflow.

## Decision 3 — Replace `sort` with `x`, `y` on the `hub-app-account` pivot (single 2D position state, no new entity)

**Decision.** REMOVE the `sort` field from the pivot block
(`aggregateProperties.pivot.aggregateProperties`) in `blueprint/hub/app.aurora.yaml`
and add two nullable `SMALLINT` fields `x` and `y`, then regenerate. After this
change the pivot carries `isFavorite` + `x` + `y` on composite PK
`(appId, accountId)` — `(x, y)` is the ONLY position state; there is no `sort`.
This is the CLI-driven workflow (HR-CODEGEN-001): edit YAML → `catalyst generate`
→ model, field-schema, DTOs, GraphQL types regenerate; the hand-written handler
bodies are re-applied from their `MANUALLY MAINTAINED` comments.

Field semantics — under the unified canvas (Decision 1), `(x, y)` is the tile's
real 2D cell in ONE grid, and group membership (`isFavorite`) is DERIVED from that
position relative to the divider band:

- **Favorite (top band)**: `(x, y)` is the tile's real cell in the favorites band
  (the top rows of the unified grid). `isFavorite = true` is derived because
  `(x, y)` falls above the divider. Both `x` and `y` are meaningful.
- **Non-favorite (below the divider)**: free `x` and `y` (gaps allowed,
  Decision 2); `isFavorite = false` because the cell falls below the divider.
- **Null `x`/`y`**: the account has never placed the tile; it falls back to flow
  placement within its band on load (its stored `isFavorite` still decides which
  band).

> **Pivot note.** The earlier semantics pinned a favorite's `y = 0` and reused `x`
> as a 1D dock order. With the unified 2D canvas a favorite has a genuine `(x, y)`
> in the top band, and `isFavorite` is derived from position at save time rather
> than carried by a cross-grid transfer. The pivot does NOT change the stored
> columns (`x`, `y`, `isFavorite`) — only how the frontend produces and reads
> them.

**Why.** The launchpad layout is intrinsically per-(app, account) data — the same
shape the pivot already models for `isFavorite`. Position is an attribute of that
preference, not a new concept, so two columns on the existing pivot is the
minimal, cohesive change. `sort` is dropped rather than kept because under free 2D
placement (Decision 2) `(x, y)` fully subsumes order: an order index alongside a
position is redundant state that can drift out of sync with the rendered layout.
One position model, one source of truth.

**Rejected alternative — keeping `sort` alongside `x`/`y`.** Retain the order
index for the dock and add `x`/`y` only for the others grid. Rejected because it
keeps two parallel position representations that must agree (the dock's `x` IS its
order), inviting drift and forcing every read/write path to decide which one wins
per group. Pinning the dock's `y = 0` and reusing `x` as its order gives the dock
its 1D order through the SAME columns the others grid uses — no second field.

**Rejected alternative — a separate launchpad-layout entity.** A new
`hub/launchpad-layout` aggregate keyed by `(appId, accountId)` holding `x/y`.
Rejected because it re-creates the pivot's own key and ownership semantics for no
gain: there is exactly one preference row per (app, account) already, and `x/y`
are attributes of that preference. Two tables would also mean two writes to keep
consistent on every save.

**DB schema-change note (dev-only — NO production deployments).** This backend
has NO SQL migration files; dev schema is applied by Sequelize
`sync({ alter: true })`. This change BOTH adds columns (`x`, `y`) and REMOVES one
(`sort`), and `sync({ alter: true })` does NOT drop columns. So the migration is a
manual, dev-only **drop+recreate**: regenerate via the CLI (the model loses
`sort`, gains `x`/`y`), the developer exports the existing `hub_app_account` data
and adapts it by hand (mapping any old `sort` ordering into `x`/`y` as desired),
DROPs the `hub_app_account` table, and lets Sequelize `sync` recreate it cleanly
on next boot. The data export/adapt is manual by the developer — we do not script
it. Captured as an explicit task in tasks.md.

## Decision 4 — Persistence: REPLACE `reorder-apps` with a `saveMyLaunchpadLayout` mutation mirroring `DashboardSaveMyLayout`

**Decision.** REMOVE the order-only `hub/app/reorder-apps` mutation
(`hubReorderApps(appIds[])`, which wrote `sort = index`) — `sort` no longer
exists, so the mutation has nothing to write. Add, in its place, a new
`additionalApis` endpoint `hub/app/save-my-launchpad-layout` (GraphQL mutation
`hubSaveMyLaunchpadLayout`, optionally a REST POST) that takes a full list of
per-app entries `{ appId, isFavorite, x, y }` and full-replaces the account's
launchpad layout in one call. It mirrors the `DashboardSaveMyLayoutLayoutHandler`
shape exactly:

- `accountId` comes ONLY from `@CurrentAccount()` (the JWT principal); any
  client-supplied account identifier is ignored (IDOR hardening,
  BR-HUB-APP-ACCOUNT-001).
- DoS guard first: cap the entry count (`MAX_LAUNCHPAD_ENTRIES`, mirror the
  dashboard `MAX_LAYOUT_ITEMS = 256` ceiling — pick one and document).
- Per-entry validation: `appId` is a valid UUID; `x`, `y` are smallint-range
  integers or null; reject duplicates of `appId`.
- Upsert per `(appId, accountId)`: existing rows are updated
  (`isFavorite`, `x`, `y`); missing rows are created lazily (BR-HUB-APP-
  ACCOUNT-002). Every tile (favorite or not) carries its real `(x, y)` cell in the
  unified canvas; `isFavorite` is derived by the frontend from that cell's band
  before the call (Decision 1).

> **Pivot note.** The backend contract here is UNCHANGED by the Decision 1 pivot.
> The handler still receives `{ appId, isFavorite, x, y }[]` and full-replaces the
> account's layout. Only the FRONTEND changed: `isFavorite` is now derived from a
> tile's position in the unified grid rather than from a cross-grid transfer. The
> BACKEND IS DONE and security-clean — do NOT change it.

**Why REPLACE `reorder-apps`, not keep it alongside.** `hubReorderApps` takes
`appIds: string[]` and means "this group's order is exactly this list", persisted
as the now-removed `sort = index`. With `sort` gone it has nothing to write; and a
single full-replace save that carries `{ appId, isFavorite, x, y }` already
expresses group membership (`isFavorite`, derived from band) and 2D placement
(`x`/`y`) in ONE call. Keeping a second mutation would mean two write paths
against the same rows with overlapping responsibility — exactly the parallel-state
drift Decision 3 removes. One mutation, one contract, matching the dashboard
precedent the team already validated. `saveMyLaunchpadLayout` is the sole
authoritative save for cross-band moves and 2D placement.

`my-preferences` (`HubAppPreference`) drops `sort` and gains `x` and `y` so the
frontend can reconstruct the exact layout on load.

**Note on `toggle-favorite`.** Today `toggle-favorite` resets `sort` to `null` on
a group change so the app lands at the end of the new group. With `sort` removed
there is no reset to perform: `toggle-favorite` flips `isFavorite` (still a valid,
idempotent, account-scoped operation), and the placement in the new group is set
by the `(x, y)` the subsequent `saveMyLaunchpadLayout` writes (the cell the
account dropped the tile into, or flow-fallback when `x`/`y` are null). The two
operations compose: toggle decides the group, the layout save decides the
position.

**Note on BR-HUB-APP-ACCOUNT-003 (now obsolete).** That rule defined the
`sort`-reset-on-toggle semantics. `sort` no longer exists, so the rule is
OBSOLETE and MUST be DEROGATED during `/business-rules:promote` at archive (with a
new-id replacement only if the `(x, y)`-on-toggle composition above warrants a
fresh rule). Likewise any rule wording that references `sort` or `reorder-apps`
(e.g. BR-001/BR-002 Implementa/Tests pointers, the reorder input-bounds pointer)
must be reconciled at promote time.

## Decision 5 — One canonical desktop layout; reflow at smaller widths; edit/persist only at desktop

**Decision.** Store ONE canonical layout authored in desktop column terms. At
tablet/phone widths the frontend reflows visually (gridstack column reflow, same
as the dashboard's `buildResponsiveColumnOpts` + `isEditableAtWidth` gate) but
NEVER persists those positions. Editing and saving are gated to desktop width,
exactly like the dashboard (`dashboard-grid.helpers.ts`, the "authored in
N-column terms" comment).

**Why.** Persisting per-breakpoint positions multiplies the stored state by the
number of breakpoints, creates ambiguity about which one is canonical, and makes
the save path resolve "which width am I editing at". The dashboard already solved
this: one desktop-authored layout, deterministic reflow down. Reusing that model
keeps the launchpad consistent with the dashboard and avoids storing layouts the
account can accidentally author at a narrow width.

**Rejected alternative — per-breakpoint stored positions.** Store `(x, y)` for
desktop, tablet, and phone independently. Rejected: storage and write
amplification, canonical-source ambiguity, and the risk of saving a degraded
narrow-width arrangement as the source of truth. Out of scope (proposal).

## Decision 6 — Keyboard a11y via a roving-grip programmatic path

**Decision.** Reordering and cross-group moves MUST be keyboard-operable
(WCAG 2.1.1 — the frontend hard gate). gridstack drag is pointer-only, so the
keyboard path is a PARALLEL, programmatic interaction that ends in the SAME
persistence call. Pattern:

- The drag grip becomes focusable (`tabindex`, real `role`/`aria-label`) instead
  of the current `aria-hidden` pointer-only chip.
- Enter/Space "grabs" the tile (enters move mode, announced via `aria-live`).
- Arrow keys move the grabbed tile one cell at a time across the unified 2D canvas;
  moving across the divider band moves the tile into the other group, which
  re-derives `isFavorite` from the new cell (Decision 1). No separate "cross-group
  key" is required — crossing the divider IS the group change — though one MAY be
  offered as an a11y shortcut that jumps the tile to the other band.
- Esc cancels (restores the pre-grab position, announced).
- Enter/Space again (or blur) commits, firing the same optimistic update +
  `saveMyLaunchpadLayout` the pointer path uses.
- An `aria-live="polite"` region announces grab, each move ("moved to row R,
  column C"), group change, cancel, and commit.

**Why.** gridstack exposes no keyboard interaction; making the grip focusable
without a key handler would be a keyboard trap (the exact reason the committed
code left the grip `aria-hidden`). A parallel programmatic path that manipulates
the same item model and calls the same save keeps one persistence contract and
avoids forking behavior between input modalities. The grip is the natural anchor:
it is already the only drag affordance, so promoting it to a real interactive
control is the least surprising place for keyboard control to live.

## Framework vs Solution split (HR-MODES-001)

- **Framework mode** (shared `@aurora/` component): the `float:true` support and
  the keyboard interaction path on `AuDashboardGrid`. These are reusable grid
  capabilities, scoped to what the launchpad needs — not speculative
  generalization. (The `acceptWidgets` input + `crossGridDrop` output from the
  refuted two-grid approach are NO LONGER needed and are superseded — see
  Decision 1-REFUTED and tasks.md.)
- **Solution mode** (the hub launchpad page + the YAML + the save handler):
  rendering favorites and all-apps in ONE unified canvas with a divider/band,
  deriving `isFavorite` from each tile's position relative to the divider on
  drop/commit, building + sending the `saveMyLaunchpadLayout` payload, declaring
  the new `additionalApis`, and the hand-written save handler body. The
  favorites-band / divider / group-from-position logic is app code, since
  gridstack has no native region concept (Decision 1).

## Security posture

- Account scoping is enforced server-side in the new handler via
  `@CurrentAccount()` — never from the wire (BR-HUB-APP-ACCOUNT-001).
- The full-replace save is range- and count-guarded before any DB work
  (DoS guard, smallint bounds, UUID format, duplicate rejection), mirroring the
  dashboard handler.
- No `as unknown as` double cast (HR-ACL-001); GraphQL types come from
  `@api/graphql`.
- Because the change touches account-scoped persistence + a new mutation, a
  `/security-review` runs BEFORE the tier verification gate (see tasks.md).
