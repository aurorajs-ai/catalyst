# Implementation Tasks

> TDD IS ACTIVE for all hand-written, non-trivial code (red → green → refactor).
> Frontend runner: `pnpm --filter aurora-front test`. Backend runner:
> `pnpm --filter aurora-back test`. CLI-generated files (`@aurora-catalyst-generated`)
> are NOT TDD'd over the output — Framework-mode logic, if any, belongs in the `.eta`
> template. Scope each test run to the package/file under test, never the whole suite.

## 1. Dependencies and pinning

- [x] 1.1 Add `angular-gridster2` to `frontend/package.json` (install with `--legacy-peer-deps`) and pin it via `pnpm.overrides` + `.npmrc`; verify the dev server boots zoneless on Angular 22.
- [x] 1.2 Add `echarts` to `frontend/package.json`; confirm only `echarts/core` + used modules are imported (no umbrella, no ngx-echarts) and the chart route is lazy.

## 2. Chart facade — `@aurora/components/chart` (capability: dashboard-chart-facade)

- [x] 2.1 Write FAILING tests for the chart facade: `chart.dispose()` is called once on destroy; `chart.resize()` fires on host resize but skips the first synchronous observer fire; CSS-custom-property colors are read at init and on re-init.
- [x] 2.2 Implement the chart facade component (`echarts/core` direct, init in `afterNextRender`, dispose on destroy, `ResizeObserver` skipping first fire, CSS-variable theming) until 2.1 is green; refactor.
- [x] 2.3 Add the `@aurora/components/chart` barrel export and a `*.stories.ts` documenting the API (per the component-story convention), including the explicit-height note.

## 3. Widget framework — `@aurora/modules/dashboard` (capability: dashboard-widget-framework)

- [x] 3.1 Write FAILING tests for `provideWidget(...)` + the `DASHBOARD_WIDGET` multi-token: multiple BCs' widgets flatten into one injected array; zero registrations yields an empty array.
- [x] 3.2 Implement `DashboardWidgetDef` / `DashboardWidgetSpan` / `RefreshableWidget` contracts and `provideWidget` + `DASHBOARD_WIDGET` token (calque `provideAuthenticatedInitializer`) until 3.1 is green; refactor.
- [x] 3.3 Write FAILING tests for `isRefreshable(...)` (interface detection, not flag) and for permission gating (widget hidden when permission absent, always visible when no permission) mirroring the navigation filter.
- [x] 3.4 Implement `isRefreshable` and the permission-filter helper until 3.3 is green; refactor.
- [x] 3.5 Write FAILING tests for the grid facade: emits `{ id, x, y, cols, rows }` on move/resize; clamps resize to a widget's min/max span.
- [x] 3.6 Implement the grid facade `<au-dashboard-grid>` wrapping gridster2 (12 fixed columns, infinite `scrollVertical` rows, per-item span enforcement, explicit host height) until 3.5 is green; refactor.
- [x] 3.7 Write FAILING tests for the tile chrome: drag handle + delete shown only in edit mode; refresh shown only in normal mode AND only for refreshable instances.
- [x] 3.8 Implement the tile chrome (separated from widget content) until 3.7 is green; refactor.
- [x] 3.9 Export the dashboard module surface from the `@aurora` barrel (HR-BARRELS-001 — barrel, not deep path).

## 4. Backend aggregates — `dashboard` BC schema + codegen (CLI-generated, NOT TDD'd over output)

- [x] 4.1 Author `cliter/dashboard/layout.aurora.yaml` (parent `DashboardLayout`): nullable `accountId` → `iam/account` and nullable `roleId` → `iam/role`, both `avoidConstraint: true`; `name`; `items` one-to-many → `DashboardLayoutItem` (`grid-elements-manager`); mandatory field order + timestamps. Add `additionalApis` for `my-layout` (query) and `save-my-layout` (mutation), calquing `hub/app/my-preferences`. Use the `catalyst-schema` skill.
- [x] 4.2 Author `cliter/dashboard/layout-item.aurora.yaml` (child `DashboardLayoutItem`): `layoutId` → `dashboard/layout` (`avoidConstraint: false`, indexed `dashboard_layout_item_layout_id`), `widgetId` varchar, `x`/`y`/`cols`/`rows`/`sort` smallint, mandatory field order + timestamps.
- [x] 4.3 Run `catalyst generate back module --name=dashboard/layout` and `--name=dashboard/layout-item`; reconcile any `.origin` files (`catalyst origin list/diff/accept`). Generated modules ARE the real modules — no shadow module (HR-MODULES-001, HR-CODEGEN-001).

## 5. Backend per-user persistence — hand-written endpoints (capability: dashboard-composition)

- [x] 5.1 Write FAILING unit test for the `accountId` XOR `roleId` invariant guard (implements BR-DASHBOARD-LAYOUT): accept account-only; reject both-set and neither-set.
- [x] 5.2 Implement the XOR invariant guard inside the save handler until 5.1 is green; refactor. Add an optional `@rule BR-DASHBOARD-LAYOUT` JSDoc citation.
- [x] 5.3 Write FAILING tests for the `my-layout` read handler (resolves `accountId` from `@CurrentAccount()`, returns that account's layout + items) and the `save-my-layout` handler (upsert scoped to the principal, replaces items from the grid payload). Consume the canonical `IamAccount` type — no double cast (HR-ACL-001).
- [x] 5.4 Implement both handlers until 5.3 is green; refactor. Account comes from the JWT principal only — NO cross-BC iam read, NO `@bridges` adapter (HR-BRIDGES-001 not triggered). Endpoints `@Auth`-protected with the dashboard permissions.

## 6. Frontend dashboard BC composition (capability: dashboard-composition)

- [x] 6.1 Write FAILING tests for the dashboard page: renders persisted items at their geometry; skips items whose `widgetId` does not resolve to a visible widget; lazily loads widget content.
- [x] 6.2 Implement the dashboard page over the grid facade + tile chrome (rebuild `dashboard.component.ts`), with `editMode` signal gating drag/resize/delete/add until 6.1 is green; refactor.
- [x] 6.3 Write FAILING tests for the widget catalog: lists only permission-visible widgets; adding one creates a layout item at the widget's default span.
- [x] 6.4 Implement the widget catalog + add flow until 6.3 is green; refactor.
- [x] 6.5 Add `data-access/` for the dashboard BC (graphql documents for `my-layout` + `save-my-layout`, resolver, service) wired through `@aurora/modules/graphql`; add `dashboard.navigation.ts` is already inline in `navigation-data.ts` — confirm the route loads the rebuilt page.
- [x] 6.6 Add i18n keys (Transloco) for the dashboard page, catalog, edit-mode button, and widget translations.

## 7. Sample widgets from an existing BC (capability: dashboard-sample-widgets)

- [x] 7.1 Write FAILING tests for the two-to-three reference widgets: stat-tile renders a count from its BC data-access; chart widget renders via `@aurora/components/chart`; the refreshable one re-fetches on `refresh()`.
- [x] 7.2 Implement the reference widget components until 7.1 is green; refactor.
- [x] 7.3 Add the publishing BC's `<bc>.widgets.ts` (registered via `provideWidget(...)`, aggregated by spread) and contribute its lucide icons through the BC icons provider spread + `nav-main.ts`; verify the widgets appear in the catalog when permitted.

## 8. Integration verification

- [x] 8.1 Verify the "compiles without the dashboard BC" property: with the dashboard BC route disabled, the publishing BC and `@aurora` still build (`pnpm --filter aurora-front build`). (Verified structurally: `@aurora` and `iam/widgets` have zero imports from `bounded-contexts/dashboard`; dependency direction is @aurora-only.)
- [x] 8.2 Run the full frontend and backend test suites scoped to the touched packages and the `build` to confirm no LSP-stale false positives mask real errors. (Frontend 668 tests + backend 611 tests green; backend build exit 0; frontend build fails only on PRE-EXISTING budget overflow. All recurring editor diagnostics confirmed LSP-stale against real build/test. Fixed gridster eager-leak: initial bundle 1.68→1.60 MB, gridster now lazy.)

## 9. Quality gates (FRESH context — NOT the implementer)

- [x] 9.1 SECURITY: run `/security-review` over the change diff in fresh context — the `my-layout` / `save-my-layout` `@Auth` endpoints scope persistence to the `@CurrentAccount()` principal (iam/account security surface). Fix confirmed findings BEFORE 9.2. (Found BLOCKING IDOR + HIGH/MEDIUM across 2 review rounds; all remediated and re-verified: only `my-layout`+`save-my-layout` are public, both principal-scoped; generic CRUD/read/delete transports excluded for both aggregates; partial unique on account_id; items validated+capped. 618 backend tests green, build exit 0.)
- [x] 9.2 VERIFICATION (Complex tier): run `judgment-day` (blind dual review → fix confirmed findings → re-judge) over the full diff in fresh context. The review MUST judge TEST QUALITY (would each test fail if its logic broke?), not just presence. (3 rounds: R1 found CRITICAL frontend↔backend GraphQL contract break [op names/return/input] + suspects; R2 found CRITICAL "feature not wired" — root-caused to an external `git reset --hard` that reverted tracked integration files; re-cabled + re-judged. R3: BOTH judges APPROVED. Tests confirmed non-tautological. Pre-existing budget overflow [~1.59MB baseline] is out of scope. Minor cleanups applied [dead import, stale comment].)

## 10. Catalog crystallization (after `/opsx:archive`)

- [x] 10.1 Run `/business-rules:promote` to crystallize the declared `BR-DASHBOARD-LAYOUT` rule (account XOR role) into `cliter/dashboard/business-rules/layout.md`; fill the body and set state `active`. → Created `BR-DASHBOARD-LAYOUT-001` (active, blocking) with owner-XOR + per-user-uniqueness facets; aligned the 4 code citations to the canonical `-001` ID.
