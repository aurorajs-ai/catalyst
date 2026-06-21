## Why

Dashboard widget **content** text — column headers, the table footer link, and chart
(bar/pie) category labels — is currently hardcoded as literal strings inside the
declarative widget definitions (`defineTableWidget`, `defineChartWidget`) and rendered
as-is. Only the widget *title* and *description* are translated. As a result, switching
the app language leaves the body of every widget in a fixed language, while the same
labels already exist — fully translated — in the `iam` and `o-auth` Transloco scopes
used by the full-list pages. The content must follow the language, reusing those
existing translations rather than duplicating them.

## What Changes

- **BREAKING (framework contract):** `TableColumnDef.header` changes meaning from a
  literal string to a **full i18n key** (e.g. `o-auth.access-token.Token`). The
  `table-widget` archetype resolves it at render time.
- **BREAKING (framework contract):** `AuroraWidgetLink.label` changes from a literal
  ("not an i18n key") to an **optional full i18n key**, defaulting to a shared
  dashboard-scope key `dashboard.widgets.SeeFullList` ("Ver listado completo" / "See
  full list"). The dashboard page resolves it; the old `'Ver más'` fallback converges on
  the same key.
- `defineChartWidget` gains opt-in fields `i18nLabels?: boolean` (default `false`) and
  `i18nLabelKeyPrefix?: string`. When enabled, the `chart-widget` archetype renders each
  data-point name as `translate(prefix + name)` with fallback to the raw code, reactively
  on language change. Data mappers stay pure (keep emitting raw enum codes).
- The dashboard page **auto-loads the Transloco scopes** its present widgets need: it
  collects every full key the widgets declare (`translation`, `description`,
  `link.label`, `columns[].header`, chart `i18nLabelKeyPrefix`), derives each scope from
  the key's first segment, loads them, and gates the grid render until they are ready
  (no flash of raw keys) — re-loading on language change.
- The BC widget definitions (`iam.widgets.ts`, `o-auth.widgets.ts`) are updated to carry
  i18n keys instead of literals, reusing existing keys (`o-auth.access-token.*`,
  `o-auth.client.GrantType.*`, `iam.account.Type.*`).
- A small number of missing keys are added: `dashboard.widgets.SeeFullList` and an
  `UNKNOWN` fallback for chart enum categories.

Out of scope (explicitly deferred): archetype chrome text ("Failed to load widget
data.", boolean `Yes`/`No`), the `StatWidget` numeric-format locale (`es-ES` hardcoded),
and time-series x-axis labels (no current chart uses them).

## Capabilities

### New Capabilities
- `widget-content-i18n`: How dashboard widget **content** strings (column headers,
  footer link label, chart category labels) are declared as full i18n keys, how the
  dashboard auto-loads the scopes those keys belong to and gates rendering until ready,
  and how the table/chart archetypes resolve those keys reactively on language change
  (including the opt-in `i18nLabels` mechanism for charts).

### Modified Capabilities
- (none — `widget-archetypes` rendering is refined by the new capability, but its
  existing requirements are not rewritten)

## Business rules affected

None. This change is purely presentational (frontend i18n of widget labels); it touches
no domain logic or invariants. The active rules in the `iam` and `o-auth` bounded
contexts are backend invariants (token issuance, OAuth flows, hub provisioning, secret
handling) and remain untouched.

## Harness rules applicable

- **HR-BARRELS-001 — COMPLY.** New/changed `@aurora` types (`TableColumnDef`,
  chart-def fields) are exported through the existing barrel; consumers import from
  `@aurora`, no deep imports added.
- **HR-BARRELS-002 — COMPLY.** Same barrel hygiene for the BC widget-definition imports;
  no cyclic or deep-leaf imports introduced.
- **HR-PORTS-001 — COMPLY.** No new cross-layer dependency: the archetypes inject
  `TranslocoService` directly, matching the established repo-wide pattern (data-table
  columns, sidebar). No `@aurora → @app` inversion; no port required.
- **HR-MODES-001 — COMPLY.** This is framework-mode work (reusable archetype +
  shared-type changes in `@aurora`); the change generalizes the pattern for all widgets.
- **HR-CODEGEN-001 — COMPLY.** None of the touched files carry the
  `@aurora-catalyst-generated` header (verified); all edits are on hand-written code, so
  no generated-code reconciliation is involved.

## Impact

- **Framework (`@aurora`):**
  - `src/@aurora/modules/widget/archetypes/table-widget.component.ts` — resolve
    `header` keys reactively.
  - `src/@aurora/modules/widget/archetypes/chart-widget.component.ts` — opt-in label
    translation when `i18nLabels`.
  - `src/@aurora/modules/widget/archetypes/chart-widget.ts` — new `i18nLabels` /
    `i18nLabelKeyPrefix` config fields.
  - `src/@aurora/modules/widget/aurora-widget-def.ts` — `AuroraWidgetLink.label`
    semantics + JSDoc.
  - `src/@aurora/modules/widget/archetypes/table-widget.ts` /
    `table-widget.component.ts` — `TableColumnDef.header` semantics + JSDoc.
  - A scope-derivation helper (collect keys → first segment → distinct scopes).
- **App (dashboard page):**
  - `src/app/.../dashboard/features/dashboard.component.ts` — auto-load derived scopes,
    gate grid render, resolve `link.label`, react to language change.
- **App (BC widget definitions):**
  - `src/app/.../iam/widgets/iam.widgets.ts` and `.../o-auth/widgets/o-auth.widgets.ts`
    — carry i18n keys; enable `i18nLabels` + prefix on the charts; drop literal
    `link.label`.
- **i18n content:** `public/i18n/dashboard/{en,es}.json` (add `SeeFullList`); add
  `UNKNOWN` enum fallback keys under the relevant `iam`/`o-auth` scopes.
- **Tests:** archetype unit tests for key resolution and language reactivity; scope
  derivation helper unit tests. TDD applies (Complex tier).
- **No backend, API, or schema impact.**
