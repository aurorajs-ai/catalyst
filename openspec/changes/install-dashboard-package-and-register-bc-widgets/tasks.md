## 1. Widget registration helper (packages/cli)

- [x] 1.1 Write the failing test `packages/cli/test/generator/packages/front-package-helpers.widgets.test.ts` for `registerWidgetProviders(ctx, bc)` over a tmpdir copy of the real scaffold `aurora-widget.providers.ts`: adds the named import from `./domains/admin/apps/<bc>/widgets/<bc>.widgets` and `...<bcCamel>WidgetProviders` (including `o-auth` → `oAuthWidgetProviders`); a second call leaves the file byte-identical; existing entries are kept in order; throws naming the file when it is missing, and when it has no `auroraWidgetProviders`. Verify it fails with `pnpm --dir packages/cli test`.
- [x] 1.2 Implement `registerWidgetProviders` in `packages/cli/src/generator/packages/front-package-helpers.ts` per design D2/D3 (resolve with `getVariableDeclarationOrThrow`, never `ArrayDriver`'s silent string lookup). Verify 1.1 passes.

## 2. Widget-publishing front installers

- [x] 2.1 Extend `front-installers-reporting.test.ts` (failing first): after install, `aurora-widget.providers.ts` holds exactly one `reportingWidgetProviders` import and one spread; the second-run byte-identical test covers this file too.
- [x] 2.2 Call the helper in `installers/front/reporting.ts`, add the file to its Prettier list, and rewrite the doc comment so it says the installer registers the reporting widgets regardless of the dashboard. Verify 2.1 passes.
- [x] 2.3 Write the failing `front-installers-queue-manager.test.ts` (pattern of the reporting test): route, navigation, icons, one `queueManagerWidgetProviders` import and spread, byte-identical second run, and failure (not a warning) when the aggregator is missing.
- [x] 2.4 Call the helper in `installers/front/queue-manager.ts` outside `safeRun`, add the file to its Prettier list, update the doc comment. Verify 2.3 passes.
- [x] 2.5 Write the failing `front-installers-identity.test.ts`: spreads for `iam` and `o-auth`, none for `tools`, one of each after a second run.
- [x] 2.6 Call the helper for `iam` and `o-auth` in `installers/front/identity.ts` outside `safeRun`, add the file to its Prettier list, update the doc comment. Verify 2.5 passes.

## 3. Dashboard navigation in the monorepo

- [x] 3.1 Create `frontend/src/app/domains/admin/apps/dashboard/{dashboard.navigation.ts,index.ts,dashboard-icons.providers.ts}` (`dashboardNavigation` with the current item, `dashboardIcons` with `lucideLayoutDashboard`); replace the inline item in `navigation-data.ts` with `...dashboardNavigation` (still in `projects`) and the inline icon in `nav-main.ts` with `...dashboardIcons`. Verify `pnpm front:build` passes and the sidebar still shows Dashboard.
- [x] 3.2 In `scripts/packager/frontend/application.mjs` remove `urlsToRemove: ['/dashboard']` and `removeLayoutDashboardIcon` (and its test in `application.test.mjs`); keep the "no apps references" assertion. Verify `pnpm test:packager` passes and the regenerated scaffold `navigation-data.ts` / `nav-main.ts` are unchanged.

## 4. Dashboard package

- [x] 4.1 Update `packages/cli/test/generator/domain/package-catalog.test.ts` to thirteen entries with `{ halves: ['back', 'front'], packageFolder: 'dashboard' }` (failing), then add the entry to `PACKAGES` in `config.ts` and the dashboard sentence to its doc comment. Verify the test passes.
- [x] 4.2 Add `scripts/packager/backend/dashboard.mjs` (copy `@api/dashboard`, `@app/dashboard`, optional acceptance/Postman; business-rules and manual sidecars) and add `dashboard` to the shipped list of `business-rules-sidecar-mirror.test.mjs` (removing it from the "no package" list). Add `writeNavigationI18nFragment` to `scripts/packager/frontend/dashboard.mjs`. Verify with `pnpm test:packager`.
- [x] 4.3 Run `node scripts/packager/publish.mjs`; verify `packages/cli/src/templates/backend/packages/dashboard/`, `templates/backend/business-rules/dashboard/` and `templates/frontend/navigation-i18n/dashboard/` exist, the frontend dashboard package includes the new navigation files, and a second run leaves `git status --porcelain -- packages/cli/src/templates` empty. Commit the mirror.
- [x] 4.4 Write the failing `back-installers-dashboard.test.ts` (pattern of `back-installers-reporting.test.ts`): `DashboardModule` declared, both Drizzle aggregators and both field-schema entries registered, GraphQL typings run last, no `db:generate`, banner names `identity`, the migration and the manual grant of `dashboard.layout.access`, byte-identical second run.
- [x] 4.5 Implement `packages/cli/src/generator/packages/installers/dashboard.ts` per design D5. Verify 4.4 passes.
- [x] 4.6 Write the failing `front-installers-dashboard.test.ts`: route `dashboard` → `dashboardRoutes`, `...dashboardNavigation`, `...dashboardIcons`, `aurora-widget.providers.ts` byte-identical before and after, byte-identical second run.
- [x] 4.7 Implement `installers/front/dashboard.ts` with the three primitives (no `safeRun`, no widget step, no lookup of other packages). Verify 4.6 passes.

## 5. CI gate and docs

- [x] 5.1 Add a `catalyst add dashboard` step (backend compile + module graph, frontend compile) after `reporting` in `.github/workflows/scaffold-build-check.yml`, and mention it in the build-check paragraph of `packages/cli/CLAUDE.md`. Verify the workflow parses (`actionlint`, or a YAML parse) and the step mirrors the `reporting` one.

## 6. Verification

- [x] 6.1 Run `pnpm --dir packages/cli test` and `pnpm test:packager`; both green.
- [x] 6.2 Run Prettier and the barrels lint over the diff (`pnpm exec prettier --check <changed files>`, `pnpm hr:lint-barrels`); both clean.
- [x] 6.3 Manual measurement (criterion 5): build the CLI (`pnpm cli:build`), create two new apps outside the repo with `catalyst new`; in app A run `add identity`, `add queue-manager`, `add dashboard`; in app B run `add identity`, `add dashboard`, `add queue-manager`. Generate the migrations, boot both, grant `dashboard.layout.access` to the admin role, open `/dashboard` and confirm the widget catalog lists the queue-manager widgets in both. Record the result in the PR.
- [x] 6.4 SPEC CONFORMITY (fresh context, read-only verifier, not the implementer): walk every requirement and scenario of `specs/package-installer-cli/spec.md`, classify each as implemented / partial / missing with file:line and covering test. Partial or missing items return to implementation before 6.5.
- [x] 6.5 `/security-review` over the diff (fresh context): the package ships the dashboard API endpoints and their `@Auth` permissions into installed apps. Fix confirmed findings before 6.6.
- [ ] 6.6 Final gate (fresh context, not the implementer): `judgment-day` with two blind judges, orchestrator verifies severe findings, fix, one scoped re-judge; plus `/code-review high` since the diff touches `packages/`.
