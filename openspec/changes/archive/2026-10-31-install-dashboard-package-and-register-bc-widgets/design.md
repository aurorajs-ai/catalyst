## Context

See proposal.md (Why). Current state that shapes the approach:

- The scaffold ships `src/app/aurora-widget.providers.ts` with an empty `auroraWidgetProviders`
  array, already spread by `aurora.provider.ts`; the packager empties it on purpose
  (`cleanAuroraWidgetProviders`). The monorepo file is the target shape: one named import from
  `./domains/admin/apps/<bc>/widgets/<bc>.widgets` and one `...<bcCamel>WidgetProviders` per BC.
- The four widgets files (`iam`, `o-auth`, `queue-manager`, `reporting`) import only `@aurora` and
  their own BC, so spreading them compiles without the dashboard. Their i18n keys live in the
  `dashboard` scope, which the dashboard frontend package already ships for every BC.
- Front installers wire through `CodeWriter` primitives (`declareFrontBoundedContext`,
  `registerFrontNavigation`, `registerBcAggregatorInNavMain`) plus one-off helpers in
  `front-package-helpers.ts` (`swapCurrentAccountAdapter`, `wireToolsFrontend`).
  `queue-manager` and `identity` wrap their steps in `safeRun` (warn and continue); `reporting` and
  `wireToolsFrontend` do not.
- The frontend dashboard template already exists (`scripts/packager/frontend/dashboard.mjs`), but the
  package is not in `PACKAGES`, has no backend template, and its sidebar item is an inline object in the
  monorepo `navigation-data.ts` (`projects` group) that the application packager strips by URL.
- The dashboard backend imports `@app/iam` (field schemas, current account), so it requires `identity`.
  The YAML declares `account` and `role` relations from `dashboard_layout` to IAM, so they need cross-BC entries.

## Goals / Non-Goals

**Goals:**
- Widget registration lives in each widget-publishing BC's own installer, independent of the dashboard.
- The dashboard installs like any other package, through the existing primitives.

**Non-Goals:**
- No package-dependency model: prerequisites stay in the banner, unchecked (as for every package).
- No change to how a developer registers a widget by hand (`catalyst-widget-creator` skill).
- No widget registration in `catalyst generate`; no new widgets.
- No role assignment of dashboard permissions.

## Decisions

**D1 — Spec home: `package-installer-cli`, not `dashboard-widget-framework`.** The framework spec
already states the runtime contract (multi-provider token, empty catalog when nobody registers). What
changes is which installer writes the aggregator, which is installer behaviour.

**D2 — One `CodeWriter` patcher, `registerWidgetProviders(srcDirectory, bc)`.** It derives
`<bcCamel>WidgetProviders` and the app-relative path from the BC name, adds the import with
`ImportDriver.createImportItems` (dedupes by imported name) and the spread with
`ArrayDriver.addArrayItem` (dedupes by whitespace-normalised text), and persists through
`saveAndTrack`. Called by `identity` (for `iam` and `o-auth`), `queue-manager` and `reporting`, then
`aurora-widget.providers.ts` joins each installer's Prettier list.
- Why `CodeWriter` and not a package helper: every patcher of a shared file honours the
  `ignored file` sentinel (`catalyst origin ignore`). The aggregator is a FULL-REWRITE target, like the
  icons aggregator patched by `registerBcAggregatorInNavMain`: a marked file is skipped silently,
  because the developer declared it hand-maintained. A first version as a helper in
  `front-package-helpers.ts` bypassed the sentinel; the code review caught it.
- Alternative: the dashboard installer scans installed BCs and registers their widgets. Rejected —
  the framework would infer from the file system what no declaration states (golden rule 1), and a BC
  installed after the dashboard would stay unregistered.
- Alternative: a declarative table of BC → widgets in `config.ts`. Rejected — the call in each
  installer is already the declaration, and `identity` wires per member in a loop.

**D3 — Fail loudly; no `safeRun` around the widget step.** After the sentinel check, the patcher
throws, naming the file, when the aggregator is absent or has no inline `auroraWidgetProviders` array.
It resolves the array node itself and passes it to `ArrayDriver`, instead of `ArrayDriver`'s
string-name lookup, which returns silently when the variable is missing. The step
is NOT wrapped in `safeRun`, even in `queue-manager` and `identity`, which wrap their other steps: a
skipped registration is exactly the invisible failure this change fixes (golden rule 2). Re-wrapping or
un-wrapping the existing steps is out of scope.

**D4 — Dashboard navigation becomes a standard per-BC navigation file.** In the monorepo, move the
inline item into `apps/dashboard/dashboard.navigation.ts` (`dashboardNavigation`), export it from a
new `apps/dashboard/index.ts`, and move `lucideLayoutDashboard` from `nav-main.ts`'s inline icons into
`apps/dashboard/dashboard-icons.providers.ts` (`dashboardIcons`). `navigation-data.ts` spreads
`...dashboardNavigation` in `projects` and `nav-main.ts` spreads `...dashboardIcons`. The front
dashboard installer then calls the same three primitives as `reporting`. In the application packager,
the dashboard special cases go away — `urlsToRemove: ['/dashboard']` and `removeLayoutDashboardIcon`
(which throws once the inline icon is gone) with its test — because the generic apps-import strip
removes the spreads. HR-BARRELS-005: the navigation is consumed through the BC barrel.
- Trade-off: `registerFrontNavigation` always appends to `navMain`, so in an installed app the item
  lands under "Platform", not "Projects" as in the monorepo — the same placement every other package
  gets (`production-planning` included). A developer moves it by editing `navigation-data.ts`.
- Alternative: a dashboard-specific step that inserts into `projects`. Rejected — new primitive for a
  cosmetic grouping no one has asked for (YAGNI).

**D5 — Backend half follows the `reporting` installer and publisher.** `installers/dashboard.ts`:
`declareBackPackageModule(ctx, 'DashboardModule', '@api/dashboard/dashboard.module.js')`,
`registerBcInDrizzleAggregation('dashboard')`, `registerModuleInFieldSchemaRegistry` for
`DashboardLayout`/`layout` and `DashboardLayoutItem`/`layout-item`, `upsertCrossBcRelationEntries` for
the YAML-declared relations to iam (`account`, `role`; as `reporting` does), format, `runGraphqlTypes` last,
banner. `scripts/packager/backend/dashboard.mjs` copies `@api/dashboard`, `@app/dashboard` and the
optional acceptance/Postman dirs, and writes the business-rules and manual sidecars. The business-rules
sidecar test drops `dashboard` from its "no package" list and adds it to the shipped list.
HR-ARTIFACTS-001: every new mirror tree sits under a root the drift gate already covers (`backend/**`,
`frontend/**`, `blueprint/*/business-rules/*.md`), so `cli-template-drift-check.yml` needs no new path.

**D6 — The frontend dashboard publisher emits its navigation i18n fragment** with
`writeNavigationI18nFragment`, as every other frontend publisher does: the page and the new navigation
file reference `navigation.Dashboard`, which the scaffold dictionary prunes.

**D7 — Test strategy (TDD), runner `pnpm --dir packages/cli test`.** Installer tests follow
`front-installers-reporting.test.ts` / `back-installers-reporting.test.ts`: copy the real application
template to a tmpdir, run the installer with a real `CodeWriter` and ts-morph `Project`, stub `exec`,
assert by regex counts, and a second-run byte-identical check. New: helper tests (adds import + spread,
idempotent, keeps existing entries, throws on missing file / missing array), front tests for
`queue-manager`, `identity` (iam + o-auth, no tools) and the reporting update, dashboard front/back
installer tests (wiring done, aggregator byte-identical), and the catalog test at thirteen. Packager
changes are covered by `pnpm test:packager`. Each test must fail if the step it covers is removed.

## Risks / Trade-offs

- [Permissions are manual] `dashboard.layout.access` and the layout permissions are registered in IAM
  at boot but assigned to no role, so after install the Dashboard item is hidden from everyone until an
  administrator grants them → the banner says so, the same step every other package's banner carries.
- [Order-dependent manual test] Criterion "widgets appear before and after the dashboard" depends on
  the page reading the registry at runtime; covered by the manual measurement in tasks, not by a unit test.
- [Uncovered widget files] A future BC that ships a `<bc>.widgets.ts` without calling the helper in
  its installer stays unregistered → the installer test of that BC is where it must be caught; no
  generic scan is added (D2).
- [Scaffold root redirect] `app.routes.ts` already redirects `''` to `dashboard`; without the package
  that target does not exist. Pre-existing and unchanged by this change.

## Migration Plan

Projects created before this change keep an empty `auroraWidgetProviders`. Re-running
`catalyst add <package>` for a widget-publishing package registers its widgets (existing files are
skipped, wiring is idempotent); then `catalyst add dashboard` installs the host. No rollback concern:
every edit is additive in the consumer's files.
