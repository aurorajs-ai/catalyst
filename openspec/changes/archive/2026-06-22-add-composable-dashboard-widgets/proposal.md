## Why

The frontend `dashboard` bounded context is an empty placeholder: a heading and a
sentence, no composition, no persistence. Meanwhile every bounded context that
ships meaningful data (hub apps, iam accounts, northwind shipments, …) has its own
landing surface but no shared, user-customizable home where each BC can surface a
focused piece of itself. We need a **composable dashboard** where bounded contexts
*declare* widgets and the user *assembles* their own layout — without coupling the
declaring BCs to the dashboard BC, and without the platform (`@aurora`) knowing any
concrete BC.

The hard constraint that shapes the whole design is the **direction of
dependencies**: a BC that publishes a widget must not import the dashboard BC (that
would be a forbidden cross-BC coupling), but every BC may depend on `@aurora` (the
platform). Therefore the widget *contract* lives in `@aurora`, and the dashboard BC
*consumes* declarations. The resulting property: an installation **without** the
dashboard BC still compiles (widgets are declared, simply never rendered);
installing the dashboard BC "turns on" what was already declared.

## What Changes

This change splits into two pieces by dependency direction. **Per-role templates
and copy-on-write are explicitly OUT OF SCOPE** (see *Impact → Out of scope*); only
the `roleId` column is added to the model to keep the door open.

### A) Widget framework in `@aurora` (frontend platform, always present)

- New `DashboardWidgetDef` contract: namespaced `id` (e.g. `'hub.launcher'`),
  `translation` (i18n key), `icon` (lucide), optional `permission` (gated exactly
  like `NavItem` — who lacks it does not see the widget), a lazy
  `component: () => Promise<Type<unknown>>`, and min/max cells in width and height.
- New `RefreshableWidget { refresh(): void }` capability interface. A widget opts
  in by *implementing* the interface (auto-detected via `instanceof`), NOT by a
  declarative flag — this avoids declaration↔reality drift.
- New widget registry calquing the existing navigation registry: each BC exports a
  `<bc>.widgets.ts` (`DashboardWidgetDef[]`), aggregated by spread. Technical
  mechanism = an `InjectionToken` with `multi: true` plus a `provideWidget(...)`
  function, modeled EXACTLY on `provideAuthenticatedInitializer`
  (`frontend/src/@aurora/modules/authentication/shared/authenticated-initializer.ts`).
- New grid facade wrapping **angular-gridster2** (validated by spike: Angular 22
  zoneless-viable; installed with `--legacy-peer-deps`, pinned via `.npmrc` +
  `pnpm.overrides`; geometry = 12 FIXED columns + infinite rows `scrollVertical`;
  per-item min/max enforced; `<gridster>` needs an explicit height).
- New tile *chrome* (painted by the dashboard, not the BC): title, drag handle
  (edit mode only), refresh button (normal/use mode, only when the widget
  implements `RefreshableWidget`), delete button (edit mode only). The chrome is
  separate from the *content* (supplied by the BC's widget component).
- New chart facade `@aurora/components/chart` over **echarts/core directly** (NOT
  ngx-echarts — the facade IS the wrapper; stacking two is redundant). Pattern:
  init in `afterNextRender`, mandatory `chart.dispose()` on destroy,
  `ResizeObserver(host) → chart.resize()` (skip the first synchronous fire),
  theming from CSS custom properties read at init/reinit. Lazy route; ~186KB gzip
  tree-shaken.

### B) Installable `dashboard` bounded context

- Dashboard page that renders the user's layout, a widget catalog (to add
  widgets), and an EXPLICIT edit mode (a button; drag/resize active only there).
- Two new aggregates via `cliter/dashboard/*.aurora.yaml` + `catalyst generate` +
  custom code: `DashboardLayout` (1 per user today, modeled for N) and
  `DashboardLayoutItem` (one row per placed widget). Gridster callbacks
  `{ id, x, y, cols, rows }` map 1:1 to `DashboardLayoutItem`.
- Per-user persistence following the `HubAppPreference` precedent: the layout
  carries `accountId` referencing `iam/account` cross-BC with `avoidConstraint:
  true` (no physical FK), resolved from the JWT principal via `@CurrentAccount()` —
  NOT via a `@bridges` adapter, exactly as `hub-my-preferences-app.handler.ts`
  does. The layout also carries a nullable `roleId` for the future templates-by-role
  story; the templates LOGIC is not implemented here.
- 2–3 real widgets published from an EXISTING BC to validate the contract
  end-to-end: a count stat-tile and an ECharts chart widget (one of them
  implementing `RefreshableWidget` to exercise the capability path).

## Capabilities

### New Capabilities

- `dashboard-widget-framework`: the `@aurora` platform contract — `DashboardWidgetDef`,
  `RefreshableWidget`, the `provideWidget` token/registry, the gridster grid facade,
  and the tile chrome. BC-agnostic; always present.
- `dashboard-chart-facade`: the `@aurora/components/chart` facade over echarts/core
  (lifecycle, dispose, resize, CSS-variable theming). Split from the widget
  framework because it is independently useful and independently testable.
- `dashboard-composition`: the `dashboard` BC — the page, the catalog, explicit edit
  mode, and `DashboardLayout` / `DashboardLayoutItem` per-user persistence (backend
  aggregates + frontend wiring).
- `dashboard-sample-widgets`: the 2–3 reference widgets published from an existing
  BC that prove the contract end-to-end (stat-tile + ECharts chart).

### Modified Capabilities

<!-- No existing OpenSpec capability has spec-level requirement changes. The dashboard
     BC placeholder has no spec; the navigation/auth patterns are calqued, not modified. -->
- _None._

## Business rules affected

The candidate BCs are `dashboard` (new — no catalog yet) and `iam` (the layout
references `iam/account`). Consulting `cliter/business-rules-index.json`: the
active `iam` rules (`BR-IAM-ACCOUNT-001` dPermissions recompute, account form
rules) govern token issuance and the account form — this change neither recomputes
permissions nor edits the account aggregate, so they are **untouched**. No rule
exists for any `dashboard` aggregate (the BC is a placeholder). No contradiction
found.

This change introduces a new domain invariant worth crystallizing: a
`DashboardLayout` is owned by EITHER an account (per-user, today's only case) XOR a
role (the future templates case), never both and never neither — even though the
templates LOGIC is deferred, the model admits both nullable FKs and the invariant
guards the column contract from day one.

### Nuevas

- BR-DASHBOARD-LAYOUT en `dashboard/layout` — Un `DashboardLayout` pertenece a una
  account (por usuario) XOR a un role (plantilla), nunca a ambos ni a ninguno;
  `accountId` y `roleId` son ambos nullable pero mutuamente excluyentes y al menos
  uno presente.

## Harness rules applicable

Paths touched, looked up via `cliter/harness-rules-index.json` `byPath`:

- **HR-PORTS-001** (`frontend/src/@aurora/**`, blocking) — **COMPLY**. The widget
  framework and chart facade in `@aurora` declare BC-agnostic contracts only
  (`DashboardWidgetDef`, `provideWidget`, grid/chart facades); no app/BC-coupled
  type, query, or import leaks into `@aurora`. BCs depend on the platform, never the
  reverse. No cross-layer dependency requires a port here.
- **HR-BARRELS-001** (`frontend/src/@aurora/**`, `…/bounded-contexts/**`,
  informational) — **COMPLY**. New `@aurora` assets are consumed through the
  `@aurora` barrel and BC `<bc>.widgets.ts` through the BC `index.ts` spread, never
  by deep-path import.
- **HR-CODEGEN-001** (`frontend/src/app/**`, `backend/src/@app/**`,
  `backend/src/@api/**`, blocking) — **COMPLY**. The two new aggregates are emitted
  by `catalyst generate`; generated files are edited in place and any `.origin` pairs
  are reconciled per the standard workflow. No shadow/parallel module is created to
  dodge a generated file.
- **HR-MODULES-001** (`backend/src/@api/**/*.module.ts`, blocking) — **COMPLY**. The
  dashboard backend modules are the CLI-generated ones; no shadow module fences off
  the generated code.
- **HR-ACL-001** (`backend/src/@app/**`, `backend/src/@bridges/**`, blocking,
  content-guarded) — **COMPLY**. No `as unknown as` double cast; the `my-layout`
  hand-written endpoint consumes the canonical `IamAccount` type from the
  `@CurrentAccount()` principal, exactly as `hub-my-preferences-app.handler.ts`.
- **HR-FLOWS-001** (`backend/src/@api/**`, `backend/src/@app/**`, blocking) —
  **COMPLY**. The hand-written `my-layout` / save-layout endpoints are declared via
  `additionalApis` in the aggregate YAML (precedent: `hub/app/my-preferences`),
  scaffolded by the CLI; no bespoke flow module bypasses the generated structure.
- **HR-BRIDGES-001** (`backend/src/@bridges/**`, blocking) — **COMPLY (not
  triggered)**. Following the `HubAppPreference` precedent, `accountId` is a plain
  UUID column (`avoidConstraint: true`) resolved from the JWT `@CurrentAccount()`
  principal; the dashboard BC performs NO cross-BC read into iam, so no bridge
  port/adapter is introduced. If a future iteration needs to read iam account data,
  THAT would require an `@bridges` port — out of scope here.
- **HR-MODES-001** (`frontend/src/app/**`, `backend/src/@app/**`, informational) —
  **COMPLY**. This is a Framework-mode change (new reusable platform contracts in
  `@aurora`); HR-MODES-001 constrains Solution mode and does not restrict the
  generalization this change deliberately performs.

No `blocking` rule is VIOLATED; proposal does not halt.

## Impact

**Frontend — `@aurora` (platform):**
- New `frontend/src/@aurora/modules/dashboard/` — widget contract, `provideWidget`
  token/registry, grid facade (gridster2), tile chrome; exported from the `@aurora`
  barrel.
- New `frontend/src/@aurora/components/chart/` — echarts/core facade component +
  barrel + story.
- New dependencies: `angular-gridster2` (pinned, `--legacy-peer-deps`,
  `pnpm.overrides`), `echarts` (echarts/core direct, lazy). `.npmrc` / root
  `package.json` overrides touched.

**Frontend — `dashboard` BC:**
- `frontend/src/app/domains/admin/bounded-contexts/dashboard/` — page rebuilt over
  the grid facade, widget catalog, explicit edit mode, `data-access/` (graphql,
  resolver, service), `dashboard.widgets.ts` is NOT here (widgets are published by
  the BCs that own the data).
- Sample widgets + `<bc>.widgets.ts` added to ONE existing BC, plus its
  `<bc>-icons.providers.ts` and the `nav-main.ts` icon spread if new icons are used.

**Backend — `dashboard` BC:**
- New `cliter/dashboard/layout.aurora.yaml` + `cliter/dashboard/layout-item.aurora.yaml`
  → `catalyst generate back module`, producing `backend/src/@app/dashboard/**` and
  `backend/src/@api/dashboard/**`.
- Hand-written `my-layout` (read) + save-layout (persist) endpoints via
  `additionalApis`, calquing `hub/app/my-preferences`.

**Out of scope (explicitly deferred):**
- Templates-by-role logic and copy-on-write — only the nullable `roleId` column is
  added now; no template resolution, no clone-on-edit behavior.
- Per-role widget defaults, dashboard sharing, multi-dashboard-per-user UX (model
  supports N, UX ships 1).
- Any `@bridges` iam read path (account comes from the JWT principal only).
- A `catalyst-cli` generator change to emit `<bc>.widgets.ts` scaffolding — if the
  registry pattern proves worth generating, that is a separate Framework-mode change.

**Security surface:** the `my-layout` / save-layout endpoints are `@Auth`-protected
and scope persistence to the authenticated account (`@CurrentAccount()`), touching
the iam/account principal — a security-review task is warranted in `tasks.md`.
