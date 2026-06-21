## 1. Framework contracts & scope helper (`@aurora`)

- [x] 1.1 RED: write failing unit tests for a scope-derivation helper — given an array of full i18n keys, it returns the distinct first-segment scopes; keyless/global keys (no dot) are ignored; duplicates collapse. Runner: `pnpm --filter aurora-front test`.
- [x] 1.2 GREEN: implement the scope-derivation helper in `@aurora/modules/widget` and export it via the barrel.
- [x] 1.3 Update shared types + JSDoc: `TableColumnDef.header` documented as a full i18n key; `AuroraWidgetLink.label` becomes optional, documented as a full i18n key defaulting to `dashboard.widgets.SeeFullList`; add `i18nLabels?: boolean` and `i18nLabelKeyPrefix?: string` to the chart def config. Keep exports flowing through the existing barrel (HR-BARRELS-001/002).

## 2. Table widget archetype

- [x] 2.1 RED: spec (with `TranslocoTestingModule`) asserting a column whose `header` is a key renders the translation, NOT the literal key, and re-renders after a language change. The test must fail if headers are rendered literally.
- [x] 2.2 GREEN: resolve `header` keys in `table-widget.component.ts` via the `*transloco` directive `t()` (no scope-inferring pipe — RULE 2), reactive on language change.

## 3. Chart widget archetype

- [x] 3.1 RED: specs for the opt-in behavior — (a) `i18nLabels: true` + prefix composes `prefix + name` and shows its translation; (b) missing translation falls back to the raw name; (c) `i18nLabels` absent → names pass through untranslated.
- [x] 3.2 GREEN: implement opt-in label translation in `chart-widget.component.ts` when building ECharts options, reactive on language change; mappers remain untouched (stay pure).

## 4. Dashboard page: scope auto-loading & link label

- [x] 4.1 RED: test that the dashboard, given a set of present widgets, derives the union of their key scopes (via the 1.2 helper) and does not expose the grid as ready until those scopes load (`scopesReady` gate); and that a language change re-triggers loading.
- [x] 4.2 GREEN: in `dashboard.component.ts`, collect the full keys of present (registered + permitted) widgets, derive scopes, load them, gate the grid render on `scopesReady`, and reload on language change (via `selectTranslation`/gating, not bare `langChanges$`).
- [x] 4.3 Resolve the footer link label in the page template: `t(link.label ?? 'dashboard.widgets.SeeFullList')`; remove the old `'Ver más'` literal fallback.

## 5. i18n content & bounded-context definitions

- [x] 5.1 Add `dashboard.widgets.SeeFullList` to `public/i18n/dashboard/{en,es}.json` ("See full list" / "Ver listado completo") and `UNKNOWN` fallback keys under the chart enum namespaces (`o-auth.client.GrantType.UNKNOWN`, `iam.account.Type.UNKNOWN`).
- [x] 5.2 Verify every column key referenced by the current table widgets (all of `accessTokenColumns`) already exists in its BC scope; add any missing field key (reusing the BC scope, no dashboard duplication).
- [x] 5.3 Migrate `o-auth.widgets.ts`: column `header`s → existing `o-auth.access-token.*` keys; enable `i18nLabels: true` + `i18nLabelKeyPrefix: 'o-auth.client.GrantType.'` on the clients bar chart; drop the literal `link.label`.
- [x] 5.4 Migrate `iam.widgets.ts`: enable `i18nLabels: true` + `i18nLabelKeyPrefix: 'iam.account.Type.'` on the accounts pie chart; convert any table headers/link labels to keys.

## 6. Verification (fresh context, before archive)

- [x] 6.1 Run `pnpm --filter aurora-front build` and the new specs (`pnpm --filter aurora-front test`) — all green; manual smoke: switch language on the dashboard and confirm headers, footer link, and chart tooltips follow the language with no raw-key flash.
- [x] 6.2 [FRESH CONTEXT — not the implementer] Run `judgment-day` (blind dual review → fix confirmed findings → re-judge) over the change diff, asserting test quality (each new test fails if its logic breaks), Complex-tier gate. — APPROVED: 2 rounds of blind dual review; confirmed CRITICAL (scope `load` path form) + real WARNINGs (grid teardown/refetch on lang change, untested chart i18n wiring, i18n scope-creep) fixed and mutation-verified; remaining items INFO-only. The 2 failing `aurora-graphql-error.handler.spec.ts` tests are pre-existing on `main` (verified on a clean tree), unrelated to this change.
