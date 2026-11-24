## 0. Setup and conventions

TDD IS ACTIVE: every task that writes hand-written logic is preceded by its failing test, run and seen
red before the implementation. Runners: `pnpm cli:test` (Mocha; scope with
`pnpm --dir packages/cli exec mocha --forbid-only "<test file>"`), `pnpm test:packager`
(`node --test "scripts/packager/**/*.test.mjs"`; scope with `node --test <file>`), and
`pnpm --filter aurora-back test -- <path>` for the reference backend. Never `git stash`.

- [x] 0.1 In the worktree run `bash scripts/worktree-link.sh`, `pnpm install` and `pnpm --dir packages/cli install`; verify `pnpm cli:test` and `pnpm test:packager` run green on the untouched branch (baseline recorded in the task notes)
- [x] 0.2 Re-measure the facts design.md relies on (cross-BC imports per context, `crossBcRelations` owners, `aurora-field-schemas.ts` entries, bridge files per token) against the current `main`; record any divergence in design.md before coding

## 1. Packager test harness (red first)

- [x] 1.1 Extend `scripts/packager/backend/application-template-imports.test.mjs` with one overlay per package (application + identity members + the package's prerequisites per the spec table + the package, never its consumers) and the full eight-package overlay; run `node --test scripts/packager/backend/application-template-imports.test.mjs` and see it fail (the six package trees do not exist yet)
- [x] 1.2 Add `scripts/packager/iag7-exclusion.test.mjs`: no path segment `iag7` under `packages/cli/src/templates/{backend,frontend}` and no `.ts` specifier (import, re-export, dynamic import, `vi.mock`) under `@app/iag7` or `@bridges/iag7`; run it and see it pass today (guard for the later steps)

## 2. Relocate the supplier-side adapters (HR-BRIDGES-003, E3) — reference backend

- [x] 2.1 Red: add to `scripts/packager/backend/application-template-imports.test.mjs` a check over `backend/src` that no file under `@bridges/common`, `@bridges/fiscal` or `@bridges/sap-integration` imports `@bridges/business-partner-portal`, and none under `@bridges/common` imports `@bridges/fiscal`; run it and see it fail on the three current adapters
- [x] 2.2 Split `CommonGeographyReaderAdapter`: move the fiscal-port half to `backend/src/@bridges/fiscal/geography/adapters/common-geography-reader.adapter.ts` and the portal-port half to `backend/src/@bridges/business-partner-portal/country/adapters/common-country-reader.adapter.ts` (`CommonCountryReaderAdapter`), each with its spec moved and split, each exported from its `adapters/index.ts`; verify `pnpm --filter aurora-back test -- src/@bridges/fiscal src/@bridges/business-partner-portal/country` passes
- [x] 2.3 Move `FiscalPurchaseTaxReaderAdapter` (and spec) to `backend/src/@bridges/business-partner-portal/purchase-tax/adapters/`; verify its spec passes at the new path
- [x] 2.4 Move `SapIntegrationPullQueueAdapter` (and spec) to `backend/src/@bridges/business-partner-portal/sap-pull/adapters/`; verify its spec passes at the new path
- [x] 2.5 `CommonModule`, `FiscalModule`, `SapIntegrationModule`: stop registering/exporting the adapters, export only the services the adapters inject (design D6 table); `BridgesModule`: register the four adapters in `providers`; update the four bridge files in `@bridges/providers/` to the new adapter paths; remove the empty `@bridges/common/` and `@bridges/fiscal/tax/`; update the adapters' JSDoc (E3, no longer zero-leak); verify 2.1 passes, `pnpm --filter aurora-back build` exits 0 and the backend unit suite of the four contexts pass
- [x] 2.6 Update `blueprint/fiscal/CONTEXT.md:163-164` to the new adapter location; verify `rg "@bridges/common" blueprint docs .claude backend/src` returns nothing

## 3. Shared CLI helpers (test-first)

- [x] 3.1 Red: `packages/cli/test/generator/packages/package-helpers.barrel.test.ts` cases for `ensureBarrelExports(barrelPath, modules)` (creates, appends only missing lines, keeps an `export {};` stub, idempotent) and for `ensureBridgesProvidersExports` delegating to it; see them fail
- [x] 3.2 Green: implement `ensureBarrelExports` in `package-helpers.ts`, make `ensureBridgesProvidersExports` call it; verify 3.1 and the existing barrel tests pass
- [x] 3.3 Red: `package-helpers.bridge-entry.test.ts` cases for `wireBridgeEntry` with `supplierModule` (added to `imports` once) and without `adapter` (no adapter in `providers`, bridge and token still wired); see them fail
- [x] 3.4 Green: make `BridgeEntry.adapter` optional and add `supplierModule`; verify the bridge-entry tests and `back-installers-production-planning.test.ts` pass
- [x] 3.5 Red: `package-helpers.queue-registry.test.ts` for `registerQueuesInQueueRegistry` over (a) the empty registry text `scripts/packager/backend/queue-manager.mjs` ships, (b) a registry already extended by another package, (c) a second identical run (byte-identical); assert imports, the name list and the retention object; see it fail
- [x] 3.6 Green: implement `registerQueuesInQueueRegistry` (look through `as`/`satisfies` initializers, skip present entries); verify 3.5 passes
- [x] 3.7 Move `copyDirectoriesStartingWith` from `scripts/packager/backend/production-planning.mjs` to `scripts/packager/lib/` (exported from `lib/index.mjs`) with a `node --test` unit test written first; verify `pnpm test:packager` still passes for production-planning

## 4. Catalog

- [x] 4.1 Red: update `packages/cli/test/generator/domain/package-catalog.test.ts` to the twelve-entry table of the spec and the "not a meta-package" assertion; see it fail
- [x] 4.2 Green: add the six entries to `PACKAGES` and update its JSDoc (prerequisites live in the banners); verify 4.1 passes

## 5. Package `common`

- [x] 5.1 Red: `scripts/packager/common-package.test.mjs` (back tree carries `@api/common`, `@app/common`, no `@bridges/common`, business-rules sidecar `common/lang.md`; front tree carries the app and `public/i18n/common`); see it fail
- [x] 5.2 Green: `scripts/packager/backend/common.mjs` and `scripts/packager/frontend/common.mjs` (pattern of production-planning); run them and verify 5.1 passes
- [x] 5.3 Red: `back-installers-common.test.ts` (declares `CommonModule` from `@api/common/common.module.js`, registers Drizzle with the five aggregates, leaves `@config/lang` and `SharedModule` unchanged, banner names `catalyst add identity`, `pnpm db:generate`, `common.access`, idempotent) and `front-installers-common.test.ts`; see them fail
- [x] 5.4 Green: replace `installers/common.ts`; add `installers/front/common.ts`; verify 5.3 passes

## 6. Package `storage-account` (backend only)

- [x] 6.1 Red: `scripts/packager/storage-account-package.test.mjs` (carries `@api`, `@app`, `@bridges/storage-account`, `@config/storage-account`, the two bridge files; no frontend tree); see it fail
- [x] 6.2 Green: `scripts/packager/backend/storage-account.mjs`; verify 6.1 passes
- [x] 6.3 Red: `back-installers-storage-account.test.ts` (module declared; `StorageAccountModule` imported in `BridgesModule`; two bridges and two tokens; providers barrel lines; no adapter class exported; banner; idempotent); see it fail
- [x] 6.4 Green: `installers/storage-account.ts`; verify 6.3 passes

## 7. Package `automation`

- [x] 7.1 Red: `scripts/packager/automation-package.test.mjs` (trees, five bridge files, rules sidecar `rules-engine.md`/`state-machine.md`); see it fail
- [x] 7.2 Green: `scripts/packager/{backend,frontend}/automation.mjs`; verify 7.1 passes
- [x] 7.3 Red: `back-installers-automation.test.ts` (module; `AutomationModule` + five bridges + five tokens; Drizzle with every automation aggregate of the reference registry; the three `crossBcRelations` entries to `iamAccount`/`iamRole`; banner; idempotent) and `front-installers-automation.test.ts`; see them fail
- [x] 7.4 Green: `installers/automation.ts`, `installers/front/automation.ts`; verify 7.3 passes

## 8. Package `fiscal`

- [x] 8.1 Red: `scripts/packager/fiscal-package.test.mjs` (trees; `@bridges/fiscal/geography/adapters/common-geography-reader.adapter.ts` and `fiscal-geography-reader.bridge.ts` present; no file imports `@bridges/business-partner-portal`); see it fail
- [x] 8.2 Green: `scripts/packager/{backend,frontend}/fiscal.mjs`; verify 8.1 passes
- [x] 8.3 Red: `back-installers-fiscal.test.ts` (module; `CommonGeographyReaderAdapter` + bridge in `providers`, `CommonModule` in `imports`, `FISCAL_GEOGRAPHY_READER` exported; Drizzle; the two `fiscalTax` relations to `common`; banner names `identity` and `common`; idempotent) and `front-installers-fiscal.test.ts`; see them fail
- [x] 8.4 Green: `installers/fiscal.ts`, `installers/front/fiscal.ts`; verify 8.3 passes

## 9. Package `sap-integration`

- [x] 9.1 Red: `scripts/packager/sap-integration-package.test.mjs` (trees; `@config/bullmq/sap-queue.{constants,module,module.spec}.ts`; no `@config/bullmq/index.ts`; no file imports `@bridges/business-partner-portal`; rules sidecar); see it fail
- [x] 9.2 Green: `scripts/packager/{backend,frontend}/sap-integration.mjs`; verify 9.1 passes
- [x] 9.3 Red: `back-installers-sap-integration.test.ts` (module; `@config/bullmq/index.ts` gains the two `export *` lines; registry gains `SAP_SYNC_QUEUE`/`SAP_PULL_QUEUE` with retention; Drizzle; banner names `identity` and `queue-manager`; idempotent) and `front-installers-sap-integration.test.ts`; see them fail
- [x] 9.4 Green: `installers/sap-integration.ts`, `installers/front/sap-integration.ts`; verify 9.3 passes

## 10. Package `business-partner-portal`

- [x] 10.1 Split the reference spec: move the iag7-isolation case of `backend/src/@config/business-partner-portal/business-partner-portal.providers.spec.ts` to `business-partner-portal.providers.iag7-isolation.spec.ts`; verify both specs pass with `pnpm --filter aurora-back test -- src/@config/business-partner-portal`
- [x] 10.2 Red: `scripts/packager/business-partner-portal-package.test.mjs` (trees; the three relocated adapters and five bridge files; `@config/business-partner-portal` without the iag7-isolation spec; `@config/bullmq/business-partner-portal-queue.*`; migration `0005_…` and the two `business_partner_portal_*` procedure dirs; rules sidecar; front tree and i18n); see it fail
- [x] 10.3 Green: `scripts/packager/{backend,frontend}/business-partner-portal.mjs` using the shared `copyDirectoriesStartingWith`; verify 10.2 and 1.2 pass
- [x] 10.4 Red: `back-installers-business-partner-portal.test.ts` (module; three E3 adapters + bridges with `CommonModule`/`FiscalModule`/`SapIntegrationModule` imported; `iamAccountProvisionerBridge` and `iamTenantWriterBridge` without adapter; tokens only in `exports`; bullmq barrel lines; seven queues + retention in the registry, coexisting with the SAP ones; Drizzle with the custom-field value schemas; every `businessPartnerPortal*` `crossBcRelations` entry; banner with the seven prerequisites in order, `db:generate`, the three SQL names, both run-scripts endpoints, the "every insert fails" warning and `businessPartnerPortal.access`; idempotent) and `front-installers-business-partner-portal.test.ts`; see them fail
- [x] 10.5 Green: `installers/business-partner-portal.ts`, `installers/front/business-partner-portal.ts`; verify 10.4 passes

## 11. Mirror, CI job and documentation

- [x] 11.1 Run `pnpm br:generate` if any rule file changed, then `node scripts/packager/publish.mjs`; verify `pnpm test:packager` is fully green (overlays of 1.1, iag7 of 1.2, the six package tests)
- [x] 11.2 Extend `.github/workflows/scaffold-build-check.yml` in place (header comment included) with `add queue-manager` and the six packages in install order, each followed by a backend build, a graph load and, when it has a frontend half, a frontend build; verify with `actionlint` if available, else by review against the spec scenario
- [x] 11.3 Update `packages/cli/CLAUDE.md` (CI paragraph) and `packages/cli/docs/add.md` (the six packages and their prerequisites); present-state prose only
- [x] 11.4 Verify `pnpm cli:test` and `pnpm test:packager` are green end to end

## 12. Boot smoke (local, outside the repository)

- [x] 12.1 `pnpm cli:build`; in a scratch directory outside the repo run `node <worktree>/packages/cli/bin/run.js new <scratch>/app`, then `add` identity, queue-manager, common, storage-account, automation, fiscal, sap-integration, business-partner-portal in order; after each, `pnpm --filter aurora-back build`, the graph load and (when it has a frontend) `pnpm --filter aurora-front build`; record every result
- [x] 12.2 Against a database created only for this smoke and a running Redis, follow only the banners: `db:generate` per context, migrate, boot, activate and run the portal SQL via run-scripts, restart; verify the backend reaches its listening state and the queue-manager panel lists the nine queues; run `pnpm --filter aurora-back test -- src/@config/business-partner-portal` in the scratch app to confirm the shipped providers spec passes there
- [x] 12.3 List every manual action the smoke needed; each one absent from a banner is fixed in that installer's banner (test-first) and the smoke step re-run; drop the scratch database afterwards
  - Fixed in installers: the portal banner now declares the Azure Document Intelligence credentials; the `queue-manager` installer pins `bullmq@^5.79.0` and installs `@bull-board/api@^8.0.1`.
  - Recorded findings outside this change (not fixed): scaffold `backend/.env` ships placeholder database values and port 8080; `REDIS_HOST`/`REDIS_PORT`/`REDIS_PASSWORD` are absent from the `.env` template; `APP_CORS_ORIGIN` must be set or `POST /o-auth/sign-in` answers 403; the route to a token for the run-scripts API (PKCE flow with the bootstrap admin and the `aurora` public client) is documented nowhere.

## 13. Gates (fresh context, not the implementer)

- [x] 13.1 SPEC CONFORMITY: a read-only verifier (Read/Grep/Glob + scoped test runs, no edits) walks every requirement and scenario of `specs/package-installer-cli/spec.md` and `specs/scaffold-build-verification/spec.md`, classifying each as implemented, partial or missing with file:line and covering test; ticked boxes are not evidence; any partial/missing returns to implementation before 13.2
- [x] 13.2 `/security-review` over the branch diff: the mirror now publishes to every consumer the portal's upload and public endpoints, its IAM account and tenant provisioning wiring (`IAM_ACCOUNT_PROVISIONER`, `IAM_TENANT_WRITER`) and the permission seeds of six contexts; fix confirmed findings before 13.3
- [x] 13.3 `judgment-day` (two blind judges → orchestrator verifies every severe finding against the code → fix → one scoped re-judge), plus `/code-review high` because the diff touches `packages/`; each judge also checks test quality ("would this test fail if the logic broke?")
- [x] 13.4 Tick every acceptance criterion of T-170 with its evidence in the task
- [x] 13.5 Last step before push: `pnpm br:generate` (if any rule file changed), then `node scripts/packager/publish.mjs`; verify `git status --porcelain packages/cli/src/templates/backend packages/cli/src/templates/frontend packages/cli/src/templates/monorepo` is empty after committing the result
