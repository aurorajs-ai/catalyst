# Tasks — add-gap-finder-system-health

TDD is ACTIVE for every hand-written change (red → green → refactor): write the FAILING test first, see it fail, THEN the implementation. Scope the runner: backend `pnpm --filter aurora-back test -- <file>`, frontend `pnpm --filter aurora-front test -- <file>`. `@aurora-catalyst-generated` files (regenerated `source-registry` module, i18n, navigation) are exempt (no TDD on artifacts the CLI overwrites). Solution mode.

## 1. Schema: source_registry latency column (schema-first, then regen)

- [x] 1.1 Add `lastLatencyMs` (`type: int`, `nullable: true`, description per design D3) to `blueprint/gap-finder/source-registry.aurora.yaml` using the `catalyst-schema` conventions.
- [x] 1.2 Regenerate the `source-registry` module (`catalyst generate` for the aggregate) and reconcile `.origin`; confirm the two seeders and any MANUALLY MAINTAINED blocks survive the regen. Regenerate `@api/graphql` types so `lastLatencyMs` is on `GapFinderSourceRegistry`.

## 2. Real adapter healthchecks (backend, TDD)

- [x] 2.1 Test `FmpAdapter.healthcheck()`: probes `getProfile({ticker:'AAPL'})` → `HEALTHY` on a well-formed profile; `SourceRateLimitedError` → `DEGRADED`; `SourceNotFoundError` (over AAPL) → `DEGRADED`; `SourceDownError`/unexpected → `DOWN`. Update the existing `fmp.adapter.spec.ts` (which asserts the old UNKNOWN behavior).
- [x] 2.2 Implement the real `FmpAdapter.healthcheck()` mapping by the typed error taxonomy (design D1); remove the UNKNOWN placeholder.
- [x] 2.3 Test + implement `FredAdapter.healthcheck()`: probes `getFxRate('EUR','USD',<today>)` with the same mapping; update `fred.adapter.spec.ts`. (The historical-price FMP adapter keeps its own probe or defers — keep its behavior consistent and documented.)

## 3. Healthcheck executor service (backend, TDD)

- [x] 3.1 Test `GapFinderSourceHealthcheckService.run()`: iterates only `isActive` rows; resolves adapter by `code` from the injected adapter map; measures latency and applies the overlay (HEALTHY + latency > `DEGRADED_LATENCY_MS` (2000) → DEGRADED); persists `lastLatencyMs` only for HEALTHY/DEGRADED, `null` for DOWN; a source with no adapter → honest skip (no write, no fabrication); a never-probed source stays UNKNOWN with nulls. Assert the `{ probed, healthy, degraded, down, skippedNoAdapter }` summary.
- [x] 3.2 Implement `@app/gap-finder/shared/services/gap-finder-source-healthcheck.service.ts`: load active `source_registry` rows via the generated get handler, build the `code → SourceAdapter` map from injected adapters, probe + time + overlay, write `health`/`lastHealthcheck`/`lastLatencyMs` via `GapFinderUpdateSourceRegistryByIdHandler`, translate `HealthStatus` → `GapFinderSourceRegistryHealthEnum` at the boundary (D9).

## 4. Healthcheck cron scheduler (backend)

- [x] 4.1 Implement `@app/gap-finder/shared/services/gap-finder-source-healthcheck.scheduler.ts` as a thin `@Cron('*/15 * * * *', { name: 'gap-finder-source-healthcheck', timeZone: 'UTC' })` wrapper: env gate `GAP_FINDER_SOURCE_HEALTHCHECK_ENABLED !== 'false'`, session advisory lock `pg_try_advisory_lock(318924756)` on a dedicated `$client.connect()` client, unlock outside `finally` (no-unsafe-finally), full delegation. Calque `gap-finder-surveillance.scheduler.ts`; document the new lock id alongside the reserved ones (982374871, 674519283, 553214789, 447829163).
- [x] 4.2 Register the scheduler + service as providers (not exported) in the generated `gap-finder.module.ts` MANUALLY MAINTAINED block; confirm `ScheduleModule` stays imported WITHOUT `forRoot`.

## 5. Study-run janitor cron (backend, TDD)

- [x] 5.1 Test `GapFinderStudyRunJanitorService.run()`: sweeps `QUEUED`/`RUNNING` with `updatedAt` older than `STALE_RUN_MINUTES` (30) → `FAILED` with `error='timeout/crash janitor'`, `finishedAt` set, `currentStep: null`, `studyId` untouched (stays NULL); a fresh in-window run is NOT touched; a `DONE`/`FAILED` run is never a candidate (idempotent); one failed write does not roll back the others. Each test must FAIL if the logic breaks.
- [x] 5.2 Implement `@app/gap-finder/shared/services/gap-finder-study-run-janitor.service.ts`: load non-terminal, non-deleted stale runs via the generated get handler, transition each via `GapFinderUpdateStudyRunByIdHandler` with the BR-018-preserving payload; return `{ swept }`. **Export `STALE_RUN_MINUTES`** — the system-health pipeline aggregator (8.x) imports it (single source of truth for the stuck threshold).
- [x] 5.3 Implement `gap-finder-study-run-janitor.scheduler.ts` (thin `@Cron('*/15 * * * *', { name: 'gap-finder-study-run-janitor', timeZone: 'UTC' })`): env gate `GAP_FINDER_STUDY_RUN_JANITOR_ENABLED !== 'false'`, advisory lock `pg_try_advisory_lock(265417839)` (new, distinct), unlock outside `finally`. Register providers in `gap-finder.module.ts`.

## 6. Cron run stamps via key-value (backend, TDD)

- [x] 6.1 Test the stamp write: a scheduler, on a finished run, calls `TOOLS_KEY_VALUE_CONFIG.setKeyValue('gapFinder.cron.<job>.lastRunAt', <now>, TIMESTAMP)` and `...lastResult` (STRING) on both success and controlled error; a `setKeyValue` failure is logged and does not abort the cron.
- [x] 6.2 Add stamp-writing to all four schedulers: the two new ones (healthcheck, janitor) and an additive edit to the existing `gap-finder-surveillance.scheduler.ts` and `gap-finder-shadow-review.scheduler.ts` (inject `TOOLS_KEY_VALUE_CONFIG`, stamp after the run) — no behavior change to surveillance/shadow-review.
- [x] 6.3 Seed the 8 stamp keys at boot with `value: null` + description via `TOOLS_KEY_VALUE_SEEDER.seedAll(..., { conflictTarget: ['id'], conflictUpdateFields: ['key','type','description'] })` (exclude `value`); fixed UUIDs per key. New `gap-finder-cron-stamps.seeder.ts` (calque the BPP seeder pattern from `catalyst-tools`).

## 7. Permissions (backend)

- [x] 7.1 Add a MANUALLY MAINTAINED region to `gap-finder.seed.ts` with `gapFinder.health.access` (query/view) and `gapFinder.health.run` (mutation), fixed UUIDs, `roleIds: []`, calquing the `gapFinder.judgment` region.

## 8. System-health query + refresh mutation (backend, TDD)

- [x] 8.1 Test the pure aggregators: `sources[]` mapping from rows; `crons[]` join of `GAP_FINDER_CRON_CATALOG` with stamps → `{ name, cronExpression, enabled, lastRunAt, lastResult, lastStatus }`; a null stamp → `lastStatus: unknown`/sin-dato (cron still present, never omitted, never fabricated); `lastStatus` derived from the `lastResult` prefix; null never coerced to 0.
- [x] 8.2 Implement the read handler `@app/gap-finder/system-health/application/system-health.handler.ts` + the `GAP_FINDER_CRON_CATALOG` in-code catalogue + pure aggregators; the handler loads `source_registry` rows and reads stamps via `TOOLS_KEY_VALUE_CONFIG.getKeyValue`.
- [x] 8.3 Test the pipeline-row aggregators (pure, TDD): `stuckRuns` selects non-terminal runs with `updatedAt` older than the **imported** janitor `STALE_RUN_MINUTES` (a fresh run is excluded; the test must FAIL if the threshold is duplicated/desynced); `recentFailures` counts only `FAILED` with `finishedAt` inside `RECENT_FAILURES_DAYS` (7) and exposes the latest `error`; quarantine grouping by `(ruleViolated, source)` with correct total and a real `0` when the tray is empty; `fxFreshness` picks the most recent row per pair by `rateDate` (returning `{ pair, rateDate, ingestedAt }`) and yields `[]` on an empty table (never a fabricated pair).
- [x] 8.4 Implement the pipeline-row aggregation in the system-health handler: read `study_run` (non-terminal + recent FAILED), `ingestion_quarantine` (`isResolved = false`) and `fx_rate` (latest per pair) via the generated get handlers; assemble the `pipeline` block server-side (design D5 — no client-side composition of CRUD queries, no new write surface).
- [x] 8.5 Implement the refresh handler delegating to `GapFinderSourceHealthcheckService.run()` and returning the updated `sources[]`.
- [x] 8.6 Add the SDL to `@api/gap-finder/system-health/graphql/gap-finder-system-health.graphql` (query `gapFinderSystemHealth` + mutation `gapFinderRefreshSourceHealth` + response types including the `pipeline` block — `stuckRuns`, `recentFailures`, `quarantine`, `fxFreshness`; latency/stamp fields nullable; consume enums from `@api/graphql`) and the slim resolvers in `@api/gap-finder/system-health/resolvers/` — query `@Auth('gapFinder.health.access')`, mutation `@Auth('gapFinder.health.run')`. Barrel-and-spread into `gap-finder.module.ts`. Regenerate `@api/graphql` types.

## 9. Backend acceptance (e2e)

- [x] 9.1 e2e in `backend/test/acceptance/gap-finder/`: seed one probed source and one never-checked source; assert `gapFinderSystemHealth` returns both (the never-checked one `UNKNOWN`, latency `null`, sin-dato) plus the catalogued crons with their stamps; assert `gapFinderRefreshSourceHealth` updates health; assert 401/403 without `gapFinder.health.access` (query) and without `gapFinder.health.run` (mutation). Cite `@rule BR-GAPFINDER-027` (healthcheck honesty; never green when never checked) and `@rule BR-GAPFINDER-028` (janitor crash-recovery preserves BR-018).
- [x] 9.2 e2e for the pipeline block: seed a stale RUNNING run + a fresh one + a recent FAILED, two unresolved quarantine rows on different `(ruleViolated, source)` and one resolved, and fx-rate rows for one pair; assert `pipeline.stuckRuns` contains only the stale run, `recentFailures` counts the FAILED with its `error`, `quarantine` totals/groups correctly (resolved excluded), and `fxFreshness` returns the latest row per pair; assert an empty fx table yields `[]`.

## 10. Frontend V8 view (TDD for derives)

- [x] 10.1 Test the presentational derives: source badge by `health` (semantic success/warning/destructive + «— sin dato»/muted for UNKNOWN/inactive), latency cell «—» for DOWN/null, source type derived from `capabilities`, cron badge by `lastStatus`, shell state mapping, `NullableValue` → «— sin dato» on null fields.
- [x] 10.2 Implement `workbench/features/health/health.page.ts` (default export; `listContainerClass('standalone')` + `au-workbench-page-header` icon (e.g. `lucideActivity`) + `WorkbenchPageShell` states; owns strings/derives; `network-only`) and the data-access `system-health.graphql.ts` composable for `gapFinderSystemHealth` + `gapFinderRefreshSourceHealth`.
- [x] 10.3 Implement the dumb tables/cards: sources table + crons table (calque iam/tag table structure), the refresh button wired to the mutation, and the honest backups/disk note (grid `1.4fr 1fr` per handoff §V8; semantic tokens only, mono tabular latency, sin-dato chips).
- [x] 10.3b Test the pipeline-row derives (TDD): stuck-run relative age + «colgado — el janitor lo pasará a FAILED» labeling; gate-failure scope note present in copy (BR-016/017: no run = not visible here); quarantine `0` renders as a real positive zero (not sin-dato); fx pair formatting + empty array → «— sin dato». Then implement the three dumb cards `stuck-runs-card`, `quarantine-card`, `fx-freshness-card` in a `1fr 1fr 1fr` row below the mockup grid (design D8; read-only, derives owned by the page).
- [x] 10.4 Add the route `health` in `workbench.routes.ts` and the nav entry (icon, permission `gapFinder.health.access`) in `workbench.navigation.ts`; register the icon in the page's `provideIcons`.
- [x] 10.5 Add `gap-finder` scope i18n keys in `es` and `en` with full parity (column labels, badges Éxito/Degradado/Caído, empties `NoSourcesFound`/`NoCronsFound`-style, backups/disk note, pipeline-row card labels incl. the «colgado — el janitor lo pasará a FAILED» badge and the gate-failure scope note).

## 11. Wire the dormant healthUrl on every workbench page

- [x] 11.1 Set `[healthUrl]="'/gap-finder/workbench/health'"` on the `au-workbench-page-shell` of every workbench page that uses the shell (triage, decisions, evolution, report, postmortem, backtesting, launch, …). Additive per page; do not change any page's data behavior. Skip the new health page itself (no self-link).

## 12. Gates (fresh context, before PR)

- [x] 12.1 **Security review** — run `/security-review` in FRESH context over the diff (new GraphQL query+mutation `gapFinderSystemHealth`/`gapFinderRefreshSourceHealth` with two new permissions; the mutation consumes external source budget; three new/edited backend-native crons writing via generated handlers and the key-value port). Fix confirmed findings before the verification gate.
- [x] 12.2 **Verification — `judgment-day`** (Complex tier: dual blind review) in FRESH context. The review MUST judge TEST QUALITY: would each new test FAIL if its logic broke? Reject tautological tests. Fix confirmed findings.
- [x] 12.3 Run `pnpm exec openspec validate add-gap-finder-system-health --strict` — must pass.
- [x] 12.4 Full targeted suites green: `pnpm --filter aurora-back test` (gap-finder scope) and `pnpm --filter aurora-front test` (health scope); `pnpm --filter aurora-back build` and `pnpm --filter aurora-front build`.

## 13. Post-archive

- [x] 13.1 After `/opsx:archive`, run `/business-rules:promote` to crystallize the two new rules declared in `proposal.md` — BR-GAPFINDER-027 (healthcheck honesty, on `gap-finder/source-registry`) and BR-GAPFINDER-028 (janitor crash-recovery, on `gap-finder/study-run`) — into their aggregate catalogs; write their statements + exhaustive case tables manually (promote does not auto-fill new-rule bodies).
