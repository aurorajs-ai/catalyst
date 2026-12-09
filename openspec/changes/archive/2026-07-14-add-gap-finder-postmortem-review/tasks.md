# Tasks — add-gap-finder-postmortem-review

TDD is ACTIVE for every hand-written change (red → green → refactor): write the FAILING test first, see it fail, THEN the implementation. Scope the runner: backend `pnpm --filter aurora-back test -- <file>`, frontend `pnpm --filter aurora-front test -- <file>`. `@aurora-catalyst-generated` files are exempt (no TDD on artifacts the CLI overwrites). Solution mode.

## 1. Pure horizon & return functions (backend, TDD)

- [x] 1.1 Test `computeHorizonMaturity(createdAt, horizonMonths)` and the tolerance-window predicate: not-yet-reached (today < maturity), inside window (`[maturity, maturity + SHADOW_REVIEW_TOLERANCE_DAYS]`), and missed (today > maturity + tolerance). Assert `SHADOW_REVIEW_TOLERANCE_DAYS = 14` is the constant driving the boundary.
- [x] 1.2 Implement the horizon/tolerance functions under `@app/gap-finder/judgment/domain/evaluators/` (pure, no DI).
- [x] 1.3 Test `computeAssetReturnPct(priceAtDecision, priceAtHorizon)`: real percentage, rounded to scale 4 via the existing `roundToScale`, with `toFiniteNumber` normalizing Drizzle numeric-strings and never coercing `''`/`null` to 0 (returns `null`).
- [x] 1.4 Implement `computeAssetReturnPct`, reusing `roundToScale`/`toFiniteNumber` from the judgment domain.

## 2. Shadow-review cron service (backend, TDD)

- [x] 2.1 Test `GapFinderShadowReviewService.run()`: writes a review for a just-matured horizon; skips a not-yet-reached horizon; skips a missed (out-of-window) horizon (no fabrication); idempotent (no row when one already exists for `(decisionId, horizonMonths)`).
- [x] 2.2 Test universal coverage: DISCARD, WAIT and ENTER decisions (including a CLOSED position's decision) all get reviews; one `getProfile` per distinct ticker; benchmarks/alpha/`rangeReached` always `null`.
- [x] 2.3 Test honest failure: a `SourceDownError`/`SourceRateLimitedError`/`SourceNotFoundError` on one ticker skips only that ticker (no writes, warning log) while others proceed; the cron never touches `outcome`, watchlist items or positions.
- [x] 2.4 Implement `@app/gap-finder/shared/services/gap-finder-shadow-review.service.ts`: load active decisions with `decision` + `company` + `decisionReviews`, group by ticker, one `getProfile` per ticker, apply the tolerance window + idempotency guard, write each row via the generated `GapFinderCreateDecisionReviewHandler` (default `handlerMeta`), return a `{ computed, skippedTickers, skippedNotMatured, skippedAlreadyPresent }` summary.

## 3. Shadow-review cron scheduler (backend)

- [x] 3.1 Implement `@app/gap-finder/shared/services/gap-finder-shadow-review.scheduler.ts` as a thin `@Cron('0 7 * * 1', { name: 'gap-finder-shadow-review', timeZone: 'UTC' })` wrapper: env gate `GAP_FINDER_SHADOW_REVIEW_ENABLED !== 'false'`, session advisory lock `pg_try_advisory_lock(447829163)` on a dedicated `$client.connect()` client, unlock outside `finally` (no-unsafe-finally), full delegation to the service. Calque `gap-finder-surveillance.scheduler.ts` exactly; document the new lock id alongside the reserved ones (982374871, 674519283, 553214789).
- [x] 3.2 Register the scheduler and service as providers (not exported) in the generated `gap-finder.module.ts` MANUALLY MAINTAINED block; confirm `ScheduleModule` stays imported WITHOUT `forRoot` (already registered since V5).

## 4. Post-mortem aggregation query (backend, TDD)

- [x] 4.1 Test the pure aggregators: omission cost by `discardCategory` (mean `assetReturnPct` at 12m, `n`; `n: 0` + null mean when empty); hit-rate by baremo cube (`study.verdict` × positive 12m return, `n`; null rate when empty); wait efficacy from watchlist lifecycle (reached-executed / reached-not-executed / not-reached); post-sale return (`realizedPnlPct` vs matured shadow `assetReturnPct`). Every aggregator propagates `null`, never a fabricated 0; alpha is always `null`.
- [x] 4.2 Implement the aggregators under `@app/gap-finder/judgment/domain/evaluators/` (pure) and the read handler `@app/gap-finder/judgment/application/post-mortem.handler.ts` that loads the joined data and delegates to them.
- [x] 4.3 Add the SDL to `@api/gap-finder/judgment/graphql/gap-finder-judgment.graphql` (query `gapFinderPostMortem` + response types; alpha/benchmark fields nullable, consuming enums from the existing decision/position graphql) and the slim resolver `@api/gap-finder/judgment/resolvers/gap-finder-post-mortem.resolver.ts` with `@Auth('gapFinder.judgment.access')`; spread it into `gap-finder.module.ts`. Regenerate `@api/graphql` types.

## 5. Backend acceptance (e2e)

- [x] 5.1 e2e in `backend/test/acceptance/gap-finder/`: seed decisions + `decision-review` rows; assert `gapFinderPostMortem` returns the expected aggregations with alpha/benchmarks `null`; assert 401/403 without `gapFinder.judgment.access`. Cite `@rule BR-GAPFINDER-025` (sin-dato where no source; never a fabricated return) and `@rule BR-GAPFINDER-026` (a DISCARD appears in omission cost).

## 6. Frontend V6 view (TDD for derives)

- [x] 6.1 Test the presentational derives: hit-rate color by threshold (≥60 / ≥50 / <50), omission-cost bar sign+color, shell state mapping, AlphaBadge renders "— sin dato" on null alpha, OmissionCostCard renders no bar for `n: 0`.
- [x] 6.2 Implement `workbench/features/postmortem/postmortem.page.ts` (default export; `listContainerClass('standalone')` + `au-workbench-page-header` icon `lucideTelescope` + `WorkbenchPageShell` states; owns strings/derives; `network-only`) and the data-access `postmortem.graphql.ts` composable for `gapFinderPostMortem`.
- [x] 6.3 Implement the dumb cards: `omission-cost-card.component.ts`, `alpha-badge.component.ts`, `wait-efficacy-card.component.ts`, `pnl-alpha-card.component.ts`, `hit-rate-summary.component.ts` (layout per handoff rows 1.3fr/1fr/1fr and 1fr/1.3fr; es-ES `formatEsNumber`, sin-dato chips, mono tabular numerals).
- [x] 6.4 Add the route `postmortem` in `workbench.routes.ts` and the nav entry (icon `lucideTelescope`, permission `gapFinder.judgment.access`) in `workbench.navigation.ts`; register the icon in the page's `provideIcons`.
- [x] 6.5 Add `gap-finder` scope i18n keys in `es` and `en` with full parity (cards labels, empty state `NoPostMortemData`-style, benchmark/currency labels for the AlphaBadge).

## 7. Light up the V9 dashboard hit-rate

- [x] 7.1 Replace the hardcoded `null` hit-rate in the V9 `engine-version-table` derive/component with the hit-rate-by-cube data from the new source, keeping "— sin dato" per cube when it has no matured reviews. Additive only — do not change the dashboard's contract. Update the DEFERRED comment.

## 8. Gates (fresh context, before PR)

- [x] 8.1 **Security review** — run `/security-review` in FRESH context over the diff (new GraphQL query surface `gapFinderPostMortem` reusing `gapFinder.judgment.access`; new backend-native cron writing via generated handlers). Fix confirmed findings before the verification gate.
- [x] 8.2 **Verification — `judgment-day`** (Complex tier: dual blind review) in FRESH context. The review MUST judge TEST QUALITY: would each new test FAIL if its logic broke? Reject tautological tests. Fix confirmed findings.
- [x] 8.3 Run `pnpm exec openspec validate add-gap-finder-postmortem-review --strict` — must pass.
- [x] 8.4 Full targeted suites green: `pnpm --filter aurora-back test` (gap-finder scope) and `pnpm --filter aurora-front test` (postmortem scope); `pnpm --filter aurora-back build` and `pnpm --filter aurora-front build`.

## 9. Post-archive

- [x] 9.1 After `/opsx:archive`, run `/business-rules:promote` to crystallize the two new rules declared in `proposal.md` (BR-GAPFINDER-025 shadow honesty/idempotency, BR-GAPFINDER-026 universal coverage) into `blueprint/gap-finder/business-rules/decision-review.md`; write their statements + exhaustive case tables manually (promote does not auto-fill new-rule bodies).
