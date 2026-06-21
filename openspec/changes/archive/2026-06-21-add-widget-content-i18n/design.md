## Context

Dashboard widgets are declared with factory functions (`defineStatWidget`,
`defineChartWidget`, `defineTableWidget`) that produce an `AuroraWidgetDef`. The widget
*title* and *description* are already i18n'd: the def stores a full Transloco key and the
dashboard page resolves it at render with `t(...)` under `provideTranslocoScope('dashboard')`,
reactive via `reRenderOnLangChange: true`.

Widget *content* text is not i18n'd: `TableColumnDef.header`, `AuroraWidgetLink.label`, and
chart category names are literals (or raw backend codes) rendered as-is. Those same labels
already exist, translated, in the `iam` and `o-auth` scopes used by the full-list pages
(`o-auth.access-token.*`, `o-auth.client.GrantType.*`, `iam.account.Type.*`). The pain point
is that these strings live inside static config objects, where the `transloco` pipe/directive
cannot reach, and the dashboard only loads the `dashboard` scope — not the BC scopes the
content keys belong to.

## Goals / Non-Goals

**Goals:**
- Translate widget content (column headers, footer link, chart bar/pie category labels)
  reactively on language change.
- Reuse the existing BC translations — single source of truth, zero duplication.
- Keep the mechanism uniform with the existing title pattern ("key in config, text at render").
- Make scope loading self-maintaining: a new BC widget brings its own scope with no dashboard edit.

**Non-Goals:**
- Archetype chrome text ("Failed to load widget data.", boolean `Yes`/`No`).
- `StatWidget` numeric-format locale (`es-ES` hardcoded) — separate concern.
- Time-series / numeric x-axis labels (no current chart uses them).
- A runtime per-user column picker (separate future feature).

## Decisions

### D1 — Content strings become full i18n keys, resolved at render
Extend the title pattern to content. `TableColumnDef.header` and `AuroraWidgetLink.label`
become **full** keys (scope included as the first segment). Resolution happens where the text
is painted, reactively. *Alternative rejected:* resolving eagerly when the def is built — defs
are constructed at provider time before the language is known and would not react to language
switches.

### D2 — Reuse BC scope keys (no duplication)
Headers and chart categories point at the existing BC keys (`o-auth.access-token.Token`,
`iam.account.Type.SERVICE`, …). *Alternative rejected:* dedicated `dashboard`-scope copies —
simpler scope loading but duplicates every field label and drifts on rename. The footer link
label is the exception: it is generic chrome, so it uses a shared `dashboard` key
(`dashboard.widgets.SeeFullList`), which keeps the link from pulling in a BC scope.

### D3 — Scopes are auto-derived from the keys, render is gated
A full key carries its scope as the first dot-segment (`o-auth.access-token.Token` → `o-auth`),
consistent with Transloco's `scopes.keepCasing: true` already set in `app.config.ts`. A helper
collects every full key the present widgets declare and derives the distinct scopes. The
dashboard loads them (`transloco.load('<scope>/<lang>')`) and **gates the grid render** behind
a `scopesReady` signal so no raw keys flash. *Alternative rejected:* a static
`provideTranslocoScope('dashboard','iam','o-auth')` list — simplest, but every new BC widget
would silently render raw keys until someone edits the dashboard. *Alternative rejected:* a
per-widget `i18nScopes` field — more verbose and redundant when the scope is already implied by
the key. The chart is the one case whose keys are built dynamically (prefix + code), so the
chart def exposes `i18nLabelKeyPrefix` precisely so its scope is derivable here.

### D4 — Archetypes inject `TranslocoService` directly (no port)
The `table-widget` and `chart-widget` archetypes inject `TranslocoService` and resolve keys at
render. This matches the established repo-wide pattern (the generated `*.columns.ts`, the
sidebar, breadcrumbs) — **HR-PORTS-001 COMPLY**: `TranslocoService` is app-wide i18n
infrastructure used uniformly, not a cross-layer/cross-BC domain dependency, so no port/adapter
is warranted; introducing one only here would be inconsistent. This is framework-mode work in
`@aurora` (**HR-MODES-001**), and no touched file is generated (**HR-CODEGEN-001 COMPLY**).
*Alternative rejected:* resolve in the page and pass resolved labels as `ngComponentOutletInputs`
— rebuilding the inputs object on every change-detection / language tick risks input-identity
churn and re-mount loops (the dashboard previously hit an NG0103 render loop under gridstack).

### D5 — Chart label translation is opt-in; mappers stay pure
A chart data-point name is sometimes a label (enum code) and sometimes data (a date). Blanket
translation would break a future time-series chart. So translation is opt-in: `i18nLabels:
boolean` (default false) + `i18nLabelKeyPrefix: string`. The data mapper is unchanged — it keeps
emitting raw codes (`SERVICE`, `AUTHORIZATION_CODE`); the chart component composes `prefix + name`
and translates with fallback to the raw name. This keeps i18n in the presentation layer and the
data layer pure. *Alternative rejected:* the mapper emits keys directly — couples the data
transform to i18n and to a translator instance it does not own.

### D6 — Test strategy (TDD, Complex tier)
Runner: `pnpm --filter aurora-front test`, scoped to the files under test. TDD (red → green →
refactor) for all hand-written logic:
- scope-derivation helper: pure unit tests (keys in → distinct scopes out; keyless/global keys ignored).
- `table-widget`: a `TranslocoTestingModule` spec asserting a header key renders its translation
  and re-renders on language change (a test that would fail if the header were rendered literally).
- `chart-widget`: specs for opt-in translation, prefix composition, fallback to raw code, and the
  non-opted passthrough.
Each test must fail if the resolution logic is removed (no tautological assertions on mocks).

## Risks / Trade-offs

- **Flash of raw keys before BC scope loads** → Mitigation: gate the grid render on `scopesReady`
  (D3); never render widget content before its scopes resolve.
- **`langChanges$` fires before the new-language JSON is loaded** (documented Transloco pitfall) →
  Mitigation: re-trigger scope loading on language change and refresh via `selectTranslation(scope)` /
  the gating signal, not on the bare `langChanges$` tick.
- **BREAKING contract change**: `header` and `link.label` are no longer literals → Mitigation: both
  BC definition files are migrated in the same change; a leftover literal degrades visibly (renders
  the string as a missing key) and is caught by the archetype specs and a manual smoke check.
- **Single prefix per chart** assumes all categories share one enum namespace → Acceptable for
  current charts (grant type, account type); a `(name) => key` resolver can replace the string
  prefix later if a chart ever mixes namespaces. Recorded as a future extension, not built now.
- **`@aurora` archetypes now depend on Transloco** → Accepted: consistent with the rest of the
  frontend; the dependency is the app's single i18n service, already ambient.

## Migration Plan

1. Framework first: update `@aurora` types (`TableColumnDef.header`, `AuroraWidgetLink.label`,
   chart-def fields) + JSDoc, the two archetype components, and the scope-derivation helper (TDD).
2. Wire the dashboard page: derive + load scopes, gate render, resolve `link.label`, react to language.
3. Migrate the BC definitions (`iam.widgets.ts`, `o-auth.widgets.ts`) to keys; enable `i18nLabels` +
   prefix on the charts; drop the literal `link.label`.
4. Add the few missing keys: `dashboard.widgets.SeeFullList` (en/es) and `UNKNOWN` enum fallbacks.
5. Verify: `pnpm --filter aurora-front build` + the new specs green; manual smoke of language switch
   on the dashboard.

Rollback: revert the change. It is presentational and self-contained — no data, schema, API, or
backend impact, so no rollback migration is needed.

## Open Questions

- Confirm that **every** column key referenced by the current table widgets (e.g. all of
  `accessTokenColumns`) already exists in its BC scope; add any missing field keys as part of step 4.
