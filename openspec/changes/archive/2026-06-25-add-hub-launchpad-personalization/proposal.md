# Launchpad as a unified personalizable space

## Why now

The HUB launchpad already ships per-account favorites and drag-to-reorder
(branch `feat/launchpad-gridstack-reorder`). Favorites render as a single-row
gridstack dock (`dock` mode) and all-apps as a 2D wrapping gridstack grid
(`grid-fixed` mode), both through the shared `AuDashboardGrid` facade. But the
current model only persists ORDER (a `sort` index) via `hubReorderApps`: there is
no way to drag an app between groups, no free 2D placement (position == order),
and the grip is pointer-only — a WCAG 2.1.1 keyboard gap that was explicitly
deferred.

This change closes those three gaps so the launchpad becomes a single
personalizable space the account fully owns: it can star/unstar by dragging
across groups, arrange the all-apps grid in 2D with intentional gaps, and do all
of it from the keyboard. It also REPLACES the order-only `sort` model with a
single 2D position model: the only position state is `(x, y)`; `sort` is removed
entirely. The work is Complex (cross-stack, custom logic on both sides, a schema
change, a removed-and-replaced mutation, an a11y interaction model) and runs
through SDD.

## What success looks like

- An account can drag a tile from all-apps INTO favorites (marks `isFavorite=true`
  and places it) and from favorites back INTO all-apps (unfavorites it), without
  a separate star click.
- The all-apps grid persists the EXACT `(x, y)` of each tile per account, gaps
  included; reloading reproduces the saved cell positions at desktop.
- Reordering and cross-group moves are fully keyboard-operable (grab, move,
  drop, cancel) with screen-reader announcements.
- One canonical desktop layout is stored; smaller widths reflow visually but
  never overwrite the saved positions.
- Every write remains scoped to the JWT principal — an account can never read or
  mutate another account's layout.

## What changes

### Backend (NestJS + Sequelize)

- Replace the `sort` field in the `hub/app-account` pivot (in
  `cliter/hub/app.aurora.yaml` `aggregateProperties.pivot`) with two nullable
  SMALLINT fields `x` and `y`. The ONLY position state is `(x, y)`; `sort` is
  removed entirely. `isFavorite` stays. Regenerate model, field-schema, DTOs,
  GraphQL types via the CLI. NOT a separate layout entity. `(x, y)` is
  interpreted per the grid the app belongs to (decided by `isFavorite`): a
  favorite lives in the single-row dock (`y` pinned to a constant, e.g. `0`; `x`
  is its dock position), a non-favorite lives in the 2D others grid (free
  `x`, `y`).
- REMOVE the order-only `hubReorderApps` mutation (it wrote `sort = index` from
  an `appIds[]` array; `sort` no longer exists). It is SUPERSEDED — not kept
  alongside — by a new account-scoped, full-replace
  `hub/app/save-my-launchpad-layout` `additionalApis` mutation that persists
  per-app `{ appId, isFavorite, x, y }` in one call. It mirrors the
  `DashboardSaveMyLayout` precedent (server-resolved account from
  `@CurrentAccount()`, IDOR-safe, capped, range-checked) and is the single
  authoritative save for cross-group moves, dock reorder, and 2D placement.
- `toggle-favorite`: no more `sort: null` reset (no `sort` field). The
  cross-group move sets the destination `(x, y)` directly, via the layout save
  that follows the toggle. Design records the new semantics.
- Replace `sort` with `x` and `y` in `HubAppPreference` (the `my-preferences`
  return shape).

### Frontend (Angular 22 + gridstack 12.6.0)

> **Pivot note (2026-06-25).** The feature GOAL is unchanged, but the frontend
> mechanism below PIVOTED mid-implementation: the two-connected-grids approach
> (`acceptWidgets`) was empirically refuted on live gridstack and replaced by ONE
> unified gridstack canvas with a top favorites band + divider, where `isFavorite`
> is derived from drop position. See design.md Decision 1 / Decision 1-REFUTED and
> tasks.md sections 4–5. The favorites horizontal scroll dock is dropped (accepted
> tradeoff). The backend and the `saveMyLaunchpadLayout` contract are unchanged.

- Wire the existing dock and grid-fixed `AuDashboardGrid` instances together as
  TWO CONNECTED gridstacks (`acceptWidgets` + the `dropped` event), so a tile can
  be dragged across the group boundary. `AuDashboardGrid` gains an `acceptWidgets`
  input and a cross-grid-drop output; the launchpad reacts by toggling favorite
  and persisting.
- Switch the all-apps grid to `float:true` so `(x, y)` carries information beyond
  order (free placement, gaps allowed). The favorites dock stays 1D single-row
  (position == order).
- Add a keyboard reorder path (roving grip: Enter/Space grab, arrows move, Esc
  cancel, `aria-live` announcements) that flows through the SAME persistence as
  pointer drag.
- Persist via the new `saveMyLaunchpadLayout` mutation; keep optimistic update +
  revert-on-error.

## Impact

- Affected specs: `hub-launchpad` (NEW capability spec).
- Affected schema: `cliter/hub/app.aurora.yaml` (pivot drops `sort`, gains
  `x`, `y`).
- Affected backend code: `@app/hub/app/application/` (new save handler +
  scaffolds; `reorder-apps` removed), `@app/hub/app-account/` (regenerated
  model/field-schema/DTOs without `sort`, with `x`/`y`),
  `@app/hub/app/application/my-preferences/` (return shape drops `sort`, adds
  `x`/`y`), `@api/hub/` (regenerated GraphQL + the new mutation; old
  `hubReorderApps` removed).
- Affected frontend code:
  `@aurora/modules/dashboard/components/dashboard-grid/` (acceptWidgets input +
  cross-grid output + keyboard path), `domains/admin/bounded-contexts/hub/
  launchpad/` (component + helpers + graphql; `sort`-based logic and the
  `reorderApps` document removed).
- DB schema change (dev-only — there are NO production deployments): the change
  both removes a column (`sort`) and adds two (`x`, `y`). Sequelize
  `sync({ alter: true })` does not DROP columns, so the migration is a manual,
  dev-only drop+recreate: regenerate via the CLI (model loses `sort`, gains
  `x`/`y`), the developer exports the existing `hub_app_account` data and adapts
  it by hand, DROPs the table, and lets Sequelize `sync` recreate it cleanly on
  next boot. Captured as an explicit task; the data export/adapt is manual (not
  scripted).

## Business rules affected

- **BR-HUB-APP-ACCOUNT-001** (active, blocking) — "La preferencia pertenece
  exclusivamente a la cuenta autenticada". This change MAINTAINS it: the new
  `saveMyLaunchpadLayout` handler resolves `accountId` exclusively from
  `@CurrentAccount()` and ignores any client-supplied identifier, exactly like
  `toggle-favorite` and the dashboard `save-my-layout` precedent. No new BR is
  introduced; the existing rule's scope extends to the new endpoint and its
  Implementa/Tests pointers (which currently cite the removed `reorder-apps`)
  must be refreshed via `/business-rules:promote` after archive.
- **BR-HUB-APP-ACCOUNT-002** (lazy upsert, no duplicates) — MAINTAINED. The
  full-replace save remains idempotent per `(appId, accountId)`; moving a tile
  across groups updates `isFavorite` on the same row, never duplicating. Its
  Implementa/Tests pointers that cite `reorder-apps` and `sort` must be refreshed
  via promote.
- **BR-HUB-APP-ACCOUNT-003** (toggle resets personal `sort` on group change) —
  OBSOLETE. `sort` no longer exists; group membership is `isFavorite` and
  placement is `(x, y)`, written directly on the layout save. This rule MUST be
  DEROGATED (and, if a replacement is still warranted, re-created with a new id
  expressing the `(x, y)`-on-toggle semantics) during `/business-rules:promote`
  at archive. Any other rule wording that references `sort` (e.g. the
  `reorder-apps` input-bounds pointer) must be reconciled at the same time.

## Harness rules applicable

Touched governed paths: `backend/src/@app/**`, `backend/src/@api/**`,
`frontend/src/@aurora/**`, `frontend/src/app/domains/admin/bounded-contexts/**`,
`frontend/src/app/**`.

- **HR-CODEGEN-001** (blocking) — COMPLY. The model, field-schema, DTOs, GraphQL
  types are regenerated from the YAML; the new save handler is a hand-written
  body inside a CLI-scaffolded `additionalApis` shell, edited in place with a
  `MANUALLY MAINTAINED — re-apply after regen` comment (same convention as the
  existing `reorder-apps` / `my-preferences` handlers). No file the CLI owns is
  hand-written from scratch.
- **HR-MODULES-001** (blocking) — COMPLY. No parallel/shadow module. The new
  endpoint is declared as `additionalApis` in the YAML; its scaffolds register
  through the existing generated `hub.module.ts` (barrel-and-spread). The
  launchpad is a CRUD-adjacent custom verb, not a protocol flow.
- **HR-FLOWS-001** (blocking) — COMPLY (not triggered). `saveMyLaunchpadLayout`
  is a single mutation over GraphQL (and optional REST), not a multi-variant
  dispatch; no composite handler is needed. If REST is also exposed, both
  transports parse-then-call the same handler — no duplicated dispatch.
- **HR-PORTS-001** (blocking) — COMPLY. The frontend `AuDashboardGrid` changes
  stay inside `@aurora/`; no `@aurora → @app` upward import is introduced. The
  cross-grid-drop output is a plain Angular `output()`, consumed by the launchpad
  page (an app-layer consumer).
- **HR-BARRELS-001 / HR-BARRELS-002** (informational / blocking) — COMPLY. New
  frontend helpers and any new component surface are imported via their module
  barrels; no deep-path imports added.
- **HR-MODES-001** (informational) — COMPLY. Session is Solution mode for the
  page wiring; the `AuDashboardGrid` generalization (acceptWidgets + cross-grid
  output + keyboard path) is a deliberate Framework-mode addition to a shared
  `@aurora/` component, scoped to what the launchpad needs. design.md records the
  framework-vs-solution split.
- **HR-ACL-001** (blocking, content-blocked) — COMPLY. No `as unknown as` double
  cast; GraphQL input/output types come from `@api/graphql` and `aurora.types`.

## Out of scope

- Per-breakpoint stored layouts (tablet/phone positions). One canonical desktop
  layout only; smaller widths reflow at render time and never persist.
- Resizable launchpad tiles. Tiles stay 1×1; only position changes.
- A unified single-canvas grid replacing the two-region split (rejected — see
  design.md).
- Role/template launchpad layouts (the `roleId`-owned analog of dashboard
  templates). Future scope.
- SQL migration tooling. There are NO production deployments; the dev schema
  change is a manual drop+recreate documented here. Introducing a migration
  framework is a separate change.
- Preserving the order-only `reorder-apps` mutation. It is removed/superseded by
  `saveMyLaunchpadLayout`, not kept alongside.
