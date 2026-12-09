## Why

The frontend production build ships an `Initial total` of **1.93 MB raw / 394.81 kB transfer** — only
70 kB under the `maximumError` of 2 MB configured in `frontend/angular.json`. A budget overrun is a
**warning**, so the build still exits 0 and the regression ships silently. A throwaway
minimal-surface experiment reached **972.50 kB raw / 217.52 kB transfer** (**−989 kB raw, −51%**)
with zero TS errors and no budget warning, so roughly half of what every user downloads before the
first route renders is dead weight.

The cause is a single edge. `frontend/src/app/app.config.ts:8` imports `HealthService` from
`@aurora`, and that alias resolves to ONE file, `frontend/src/@aurora/index.ts`, which re-exports
every group. The mechanism is **not** module-level side effects — none of the sub-barrels has one,
and a top-level `new Map()` in `report-cell-renderer.registry.ts` costs 0 kB. The mechanism is
**re-exported Angular component classes, which the build does not tree-shake**: `dashboard-grid`
+100 kB, `buildReportColumns` +128 kB, `report-filter-form` +80 kB, `dashboard-tile` +68 kB. Six
eager files hold the whole payload open for the other 288.

## What Changes

- Add **explicit per-sub-barrel path aliases** for `@aurora` in `frontend/tsconfig.json` — one entry
  per public surface (`@aurora/components`, `@aurora/lib`, `@aurora/modules/health`, …), never a
  `@aurora/*` glob. An explicit list makes the alias itself the enforcement: a deep path into an
  implementation file does not resolve, so it does not compile. `frontend/tsconfig.json` already
  uses this pattern at scale — Spartan has 56 entries of the form
  `"@spartan-ng/helm/button": ["./libs/ui/button/src/index.ts"]`.
- Migrate the **six eager files** off the root barrel onto those aliases: `app.config.ts`,
  `app.routes.ts`, `aurora.provider.ts`, `aurora-widget.providers.ts`, and the two BC widget
  registries it pulls (`iam.widgets.ts`, `o-auth.widgets.ts`). The other 288 consumers keep using
  `from '@aurora'`; 38 of the 42 currently-eager files become lazy for free once the two app-side
  edges are cut.
- Cut the **`iam/account`** edge: `aurora.provider.ts` imports `CurrentAccountIamAdapter` from the
  module barrel, which re-exports `./features`. Expose the adapter through a bounded public
  sub-barrel and import from there. Measured on its own: **1.93 MB → 1.75 MB (~180 kB)**. This cut
  is independent of the rule change below.
- **DEROGATE HR-BARRELS-001** and create **HR-BARRELS-003** with a new identifier. The frontend
  clause of HR-BARRELS-001 says `@aurora` is "un alias a un ÚNICO barrel, siempre `from '@aurora'`"
  and its Caso #9 says "nunca subrutas (el alias no las resuelve)". That parenthetical is a
  statement of fact about the tsconfig, and it stops being true. Per catalog convention a semantic
  change is never edited in place. Only the frontend clause and Caso #9 change; identifiers are
  never reused.
- Re-tune the `initial` budgets in `frontend/angular.json` to the measured floor, so the budget is a
  useful alarm again instead of a permanent warning (today `maximumWarning: 1.5MB`,
  `maximumError: 2MB`).
- Mirror the convention to every generated app via the packager (`node scripts/packager/publish.mjs`,
  gated by `pnpm test:packager`). `packages/cli/src/templates/**` is never hand-edited.
- Clean one nit: `@aurora/modules/authentication/shared/authentication.types.ts` imports `ValueOf`
  from `@aurora` — a self-referential barrel import, type-only and harmless at build.

## Capabilities

### New Capabilities

- `frontend-aurora-import-surface`: the public import surface of the frontend `@aurora` framework
  layer — which subpaths resolve and which deliberately do not, which sub-barrels must exist, the
  production `Initial total` budget the surface has to keep, and the catalog state that sanctions
  the convention (HR-BARRELS-001 derogated, HR-BARRELS-003 active).

  No existing capability is a home for this. `barrels-lint-guard` governs the deterministic linter,
  not the alias contract. `harness-rules-catalog` governs catalog *tooling* (parser, generate,
  validate, hooks), not rule *content* — derogating a rule changes no tooling behaviour.
  `frontend-angular-22` governs the toolchain version, and `frontend-clean-scaffold-boot` governs
  the published scaffold's type-check and boot. "Which `@aurora` subpaths resolve, and what the
  eager payload must be" has no owner today.

### Modified Capabilities

- `barrels-lint-guard`: the linter's governed-unit discriminant currently treats
  `@aurora/modules/<module>` as a governed unit on the BACKEND only; the frontend `@aurora` layer is
  outside every unit, so nothing there is checked. Once the frontend gains real sub-barrel
  specifiers, the linter must treat the frontend `@aurora` layer as governed too — accepting the
  declared sub-barrels and flagging an implementation-file target reached by a relative escape,
  which the alias list alone cannot prevent.

## Business rules affected

- **BR-COMMON-LANG-001** — `mantiene`. Governs `frontend/src/@aurora/modules/lang/**`. The change
  rewrites how `LangService` is imported (`@aurora` → `@aurora/modules/lang`); no file under
  `modules/lang/**` is edited and no lang behaviour changes.
- **BR-COMMON-LANG-002** — `mantiene`. Same path, same reasoning.

No other rule's `paths` in `blueprint/business-rules-index.json` matches a touched file, and no new
business rule is created: this change is build configuration and import form, with no domain
invariant in it.

## Harness rules applicable

- **HR-BARRELS-001** (`informational`) — **DEROGATE**. Its frontend clause and Caso #9 assert that
  `@aurora` resolves a single barrel and no subpaths; this change makes declared subpaths resolve.
  The rule moves to `state: derogated` and is superseded by **HR-BARRELS-003**, whose Enunciado is
  near-identical apart from the frontend clause. Note the rule's own Enunciado already blesses the
  mechanism and calls it OBLIGATORIO in the analogous backend case
  (`@aurora/modules/authentication/domain/ports`, imported by sub-barrel so the root barrel does not
  drag `AuthenticationModule`, per HR-MODGRAPH-001), and Caso #2 already permits public
  sub-barrels — so the delta is narrow, not a reversal.
- **HR-BARRELS-002** (`blocking`) — **COMPLY**, unaffected. It shares the `paths` block of
  `blueprint/harness-rules/barrels.md` (hence the `byPath` match on the frontend), but its Enunciado is
  scoped to `backend/src/@bridges/<bc>/<module>`: module barrel exports contracts, `adapters/`
  exports wiring. No `@bridges` file is touched and no `@bridges` barrel changes content. The new
  `iam/account/adapters/index.ts` follows the same two-surface idiom by analogy; it is not governed
  by this rule and the derogation does not reach it.
- **HR-PORTS-001** (`blocking`) — **COMPLY**. The `CurrentAccountService` port stays in `@aurora`,
  the `CurrentAccountIamAdapter` stays in app, and the `{ provide, useClass }` wiring stays in
  `aurora.provider.ts`. Only the adapter's file location and the import specifier change; no
  app-coupled type or query moves into `@aurora`.
- **HR-CODEGEN-001** (`blocking`) — **COMPLY**. `iam/account/index.ts` and
  `iam/account/data-access/index.ts` carry the `@aurora-catalyst-generated` header and are edited IN
  PLACE inside their `/* #region customizations */` blocks; `.origin` reconciles on the next regen.
  No parallel "custom" barrel is created (that would be the shadow-module antipattern,
  HR-MODULES-001). The CLI templates are regenerated with the packager, never hand-edited.
- **HR-MODES-001** (`informational`) — **COMPLY**. This is Framework-mode work: the change owns the
  `@aurora` public surface and propagates it to the generator via the packager. The alias list is
  enumerated from real consumers, with no speculative entries added "por si acaso".

## Impact

- **Configuration**: `frontend/tsconfig.json` (new alias entries), `frontend/angular.json`
  (`initial` budgets re-tuned to the measured floor).
- **Frontend source**: six eager files migrated (`src/app/app.config.ts`, `src/app/app.routes.ts`,
  `src/app/aurora.provider.ts`, `src/app/aurora-widget.providers.ts`,
  `src/app/domains/admin/apps/iam/widgets/iam.widgets.ts`,
  `src/app/domains/admin/apps/o-auth/widgets/o-auth.widgets.ts`); one adapter relocated into a new
  bounded sub-barrel under `src/app/domains/admin/apps/iam/account/`; one self-referential type
  import cleaned in `src/@aurora/modules/authentication/shared/authentication.types.ts`.
- **Harness catalog**: `blueprint/harness-rules/barrels.md` (derogate HR-BARRELS-001, add
  HR-BARRELS-003), regenerated `blueprint/harness-rules-index.json` and `docs/harness-rules/INDEX.md`.
- **Generated apps**: the alias list and the `@aurora` barrel are mirrored to
  `packages/cli/src/templates/frontend/application/` by `node scripts/packager/publish.mjs`, so every
  app the CLI emits inherits this convention. That raises the bar on the alias design and is a
  further argument for the explicit list over a permissive glob.
- **Risk**: reshaping barrels has crashed boot in this repo before (`paramtype undefined` from a
  dependency cycle a barrel closed) while the build stayed green. Compilation is not the acceptance
  signal; the app must be observed to BOOT.
- **Not impacted**: no runtime behaviour, no API, no dependency version, no security surface.
