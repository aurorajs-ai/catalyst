## Why

In an application assembled with `catalyst new` + `catalyst add`, no bounded-context widget ever
appears: `catalyst add` copies `<bc>.widgets.ts`, but no installer spreads it into
`aurora-widget.providers.ts`, and the dashboard that hosts widgets (page + per-user layout storage) is
not an installable package. Widget registration is a framework concern (`@aurora/modules/widget`), so
it must not depend on whether, or when, the dashboard is installed.

## What Changes

- Each frontend installer of a package that publishes widgets — `identity` (for `iam` and `o-auth`),
  `queue-manager` and `reporting` — appends `...<bc>WidgetProviders` (and its import) to
  `auroraWidgetProviders` in `src/app/aurora-widget.providers.ts`, always, with or without the
  dashboard. Idempotent: a second install adds nothing. A missing aggregator fails the install.
- New catalog package `dashboard` (`halves: ['back', 'front']`), so `catalyst add dashboard`:
  - backend: ships the `dashboard` bounded context (`layout`, `layout-item`, per-user layout) and
    wires `DashboardModule`, both Drizzle aggregators and the field-schema registry;
  - frontend: ships the host page, routes it at `/dashboard` and adds it to the sidebar.
- The dashboard installer registers no widget and never checks which packages are installed.
- The monorepo's dashboard navigation moves from an inline item in `navigation-data.ts` to the
  standard per-BC `dashboard.navigation.ts` + `index.ts` + `dashboard-icons.providers.ts`, so the
  existing installer primitives can wire it.
- Packager: new backend publisher for `dashboard`; the frontend publisher also emits its navigation
  i18n fragment; the dashboard business rules ship as a sidecar like every other package.
- The doc comment of `installers/front/reporting.ts` stops saying it does not register widgets.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `package-installer-cli`: the catalog gains `dashboard` (thirteen packages); widget-publishing front
  installers register their widget providers; `catalyst add dashboard` installs and wires both halves
  without registering widgets; the dashboard bounded context now ships its business-rules sidecar.

## Business rules affected

- `BR-DASHBOARD-LAYOUT-001` — mantiene (the shipped backend is the monorepo's, unchanged).
- `BR-DASHBOARD-LAYOUT-002` — mantiene.

## Harness rules applicable

- `HR-ARTIFACTS-001` COMPLY — the new mirror trees (`templates/backend/packages/dashboard`, the
  dashboard navigation-i18n fragment and business-rules sidecar) live under template roots that
  `cli-template-drift-check.yml` already regenerates and compares.
- `HR-CODEGEN-001` COMPLY — the generated dashboard files are copied as-is; no `.origin` flow involved.
- `HR-BARRELS-005` COMPLY — the dashboard navigation is exposed through a new `apps/dashboard/index.ts`
  barrel, the same shape every other bounded context uses.
- `HR-PORTS-001` COMPLY — the cross-BC widget fan-in stays in the app-root aggregator, never in
  `@aurora`.

## Impact

- `packages/cli/src/generator/domain/config.ts` (`PACKAGES`), `front-package-helpers.ts` (new widget
  registration helper), `installers/front/{identity,queue-manager,reporting}.ts`, new
  `installers/dashboard.ts` and `installers/front/dashboard.ts`, and their tests.
- `frontend/src/app/domains/admin/{navigation-data.ts,layout/sidebar/nav-main.ts}` and
  `apps/dashboard/` (navigation, barrel, icons).
- `scripts/packager/backend/dashboard.mjs` (new), `scripts/packager/frontend/{dashboard,application}.mjs`,
  sidecar mirror test; regenerated mirror under `packages/cli/src/templates/`.
- `.github/workflows/scaffold-build-check.yml` gains a `catalyst add dashboard` step.
