# gap-finder engine (Fase 3 complete — blocks 1-8)

The Valuation Gap Finder engine (PRD Fase 3, `gap-finder/valuation-gap-tool-v2.md` §4-§7): a pure
calculation core (blocks 1-5), a point-in-time input assembler (block 6), and a REST compute flow
that persists an immutable study snapshot (block 7). Everything under `engine/domain/` is plain
TypeScript — **zero imports of NestJS, the database, or HTTP** (pinned by
`engine/domain/domain-purity.spec.ts`). `engine/application/` is where I/O and NestJS live.

## Layout

```
engine/domain/
├── engine-parameters.ts          # ENGINE_VERSION + every scoring parameter, one versioned unit
├── models/                       # EngineInput, EngineResult, GapBreakdown, FairValueRange, ...
├── calculators/
│   ├── shared/                   # median, percentile, CAGR, rounding, company-multiples helpers
│   ├── baremo.ts                 # §4 five-level scoring
│   ├── fair-value.ts             # §5 bear/base/bull range
│   ├── inverse-dcf.ts            # §5 inverse DCF (bisection)
│   ├── market-share.ts           # §7 revenue share
│   ├── relative-debt.ts          # §7 ND/EBITDA vs peer median
│   ├── estimates-track-record.ts # §6 vintages vs actuals
│   └── study-delta.ts            # evolución — delta vs previous study
├── compute-engine-result.ts       # orchestrator: composes every calculator into one EngineResult
└── __fixtures__/                  # golden datasets (a/b/c) + golden-datasets.spec.ts

engine/application/
├── engine-input.assembler.ts      # I/O: BD (generated handlers) + ProfileProvider, asOfDate semantics
├── engine-assembly.types.ts       # AssembleEngineInputRequest, EngineAssembly, degradation flags
├── engine.errors.ts               # CompanyNotIngestedError, Missing/UnavailableMarketSnapshotError
├── compute-study.handler.ts       # composite: assemble → compute → persist (live) → respond
└── compute-study-response.types.ts

engine/shared/functions/
└── gap-finder-compute-peer-group-hash.function.ts  # sha1 of sorted active peer tickers
```

## The compute flow (blocks 6-7)

`POST /api/gap-finder/engine/compute` (`@Auth('gapFinder.engine.create')`, body
`{ ticker, asOfDate?, marketSnapshot?, force? }`) → `GapFinderComputeStudyController` (thin, parses
only) → `ComputeStudyHandler` (composite, HR-FLOWS-001):

1. Validates the payload (2a's `assertValidInput` pattern, including the null/undefined-body guard).
2. `EngineInputAssembler.assemble(...)` — the ONLY piece with I/O. Live mode (no `asOfDate`) pulls
   the target + active peer group from the generated CRUD handlers and the live market snapshot
   from `ProfileProvider`; `asOfDate` mode filters financials by `filingDate ≤ asOfDate` (null
   `filingDate` excluded + counted as degradation) and vintages by `estimateDate ≤ asOfDate`,
   REQUIRES a caller-provided `marketSnapshot`, and NEVER calls `ProfileProvider`.
3. `computeEngineResult(engineInput)` — the pure core, unchanged from blocks 1-5.
4. `result.notRated` → `422 Unprocessable Entity`, nothing persisted.
5. Live mode only: persists a NEW `study` row (BR-GAPFINDER-004 — always `create`, never `update`)
   plus the `market_share` rows for `result.marketShare`, find-or-create by
   `(companyId, peerGroupHash, fiscalYear)` so a re-compute never duplicates a row.
6. `asOfDate` mode: returns the result WITHOUT persisting anything (a counterfactual query is not
   part of the historical record — see the "asOfDate is not yet useful" caveat below).

### Gotcha — round before you persist (real bug caught by the live smoke test)

The `study`/`market-share` `FieldSchema` decimal fields (`decimals: [precision, scale]`) validate
the RAW `value.toString()` against `precision` (integer digits + decimal digits combined) — it does
**not** round first. A calculator's native-float output (e.g. `100 / 3 === 33.333333333333336`, or
any real division result) fails with `"evEbitda: exceeds precision of 10 digits"` even though the
*true* value fits comfortably once rounded to 4 decimals. `ComputeStudyHandler.round(value, decimals)`
rounds every decimal field to its column's declared scale immediately before assigning it into the
create payload — this is NOT optional and NOT covered by the domain's own `roundToScale` (that one
only rounds the composite score at its own final boundary inside `computeBaremo`, block 5). Unit
tests with clean integer mocks never exercise this path; only a real AAPL compute against real DB
data surfaced it (block 8.2). If you add a new decimal field to the study/market-share payload,
round it here too.

### Gotcha — `asOfDate` mode is NOT yet useful with real data (documented, not a bug)

Every peer in `asOfDate` mode degrades to a `{ price: 0 }` snapshot (design D2/D6 — Fase 3 has no
historical price feed for peers; 3b brings one). Since all 4 scored multiples need a peer median
derived from a price-dependent metric, a real `asOfDate` compute against real data lands on
`NOT_RATED` (0 computable multiples) today — `422`, nothing persisted, which still satisfies the
"asOfDate never pollutes the study history" contract, just via the NOT_RATED path rather than a
`200`. This is expected until Fase 3b's backtester supplies historical peer prices.

## Versioning discipline (D3 — MANDATORY)

`ENGINE_VERSION` (currently `1.1.0`) and every parameter live together in `engine-parameters.ts`.
**Changing ANY parameter or ANY calculator formula requires, in the SAME commit:**

1. A version bump in `ENGINE_VERSION`.
2. Regenerating the golden datasets' expected values in `__fixtures__/golden-datasets.spec.ts`
   (they WILL fail otherwise — that failure is the point, not a bug to silence).
3. If the change is a real recalibration (not a bugfix), a note in the commit body explaining why.

Never adjust a golden's expected value to "make the test pass" without also bumping the version —
the two are the same action; splitting them defeats the reproducibility guarantee (D3: same
EngineInput + same engineVersion ⇒ same EngineResult, forever).

### `1.0.0` → `1.1.0` (Fase 2b — FX normalization, BR-GAPFINDER-010)

`market-share.ts` changed from summing raw, unconverted `revenue` across peers to summing
`revenue · fxRate` in a common comparison currency (`COMPARISON_CURRENCY`, design D1-D3 in
`add-gap-finder-fx-normalization`). This is a METHODOLOGY change, not an implementation bugfix
(the OLD formula was internally consistent, just wrong when peers reported in different
currencies) — it changes `market-share`'s output for any peer group mixing currencies, so
BR-GAPFINDER-010 required the version bump AND the golden regen in the same commit:

- `AnnualFinancialsPoint` gained `currency?`/`fxRate?`; `CompanyFinancialsInput` gained `currency?`.
  Both fields are OPTIONAL (backward-compatible): a point without them behaves as "no FX coverage"
  (see below), never as an implicit same-currency assumption.
- `computeMarketShare` now requires `fxRate` on BOTH the target's point (for that year) and each
  peer's point to include them in the sum; missing `fxRate` degrades the target's year to
  `revenueSharePct: null` (with a reason) or excludes just that peer, respectively — never a
  fabricated rate (D5/FR-18).
- Golden fixture (a) (`golden-aapl.fixture.ts`) is the only one whose market-share EXPECTED
  VALUES actually changed: it mixes SONY (JPY) and TSM (TWD) with USD peers. Its own doc comment
  documents the frozen, documented-plausible FX rate table used and the independent
  (from-scratch script) recomputation of the 2021-2025 expected shares. Fixtures (b) and (c) are
  single-currency (USD) synthetic cases — adding `currency: 'USD'`/`fxRate: 1` to every point
  left their expected values UNCHANGED (the arithmetic is identical when every `fxRate` is 1).
- The other 4 scored multiples (EV/EBITDA, PE fwd, P/FCF, EV/Sales) and the relative-debt series
  are ratio-based/dimensionless and currency-invariant (see design's Risks/Trade-offs) — their
  expected values are untouched by this bump.

`COMPARISON_CURRENCY` (env var, default `USD`) is an ASSEMBLY-TIME SETTING, not a scoring
parameter — it lives in `EngineInputAssembler`/`IngestionService` (read via `ConfigService`), NOT
in `engine-parameters.ts`. Changing it changes which FX rates get resolved and persisted, but it
does NOT bump `ENGINE_VERSION`: the formula and every weight/threshold stay identical, only the
common currency target of the (already-versioned) `revenue · fxRate` sum changes.

## Parameter defaults chosen (documented, not fixed by the spec)

| Parameter | Value | Rationale |
| --- | --- | --- |
| `multipleWeights` | EV/EBITDA .35 / PE fwd .30 / P/FCF .25 / EV/Sales .10 | PRD's suggested split (§4 step 4) |
| `verdictThresholds` | low .10 / high .30 | PRD's exact table (§4 step 5) |
| `growthAdjustmentK` | 0.5 | Conservative midpoint: a 10pp CAGR edge shaves 5pp off the gap. Fase 3b calibrates against realized returns |
| `debtPenalty.penaltyPerTurn` / `.maxPenalty` | 0.05 / 0.30 | Each full turn of ND/EBITDA over peer-median+1x adds 5pp to the score, capped at 30pp (roughly one classification band) |
| `dcf.wacc` / `.terminalGrowth` | 0.10 / 0.025 | Standard mid-point discount rate; long-run nominal GDP growth as terminal assumption |
| `dcf.plausibility` | ±2pp plausible, ±8pp exigente, beyond implausible | Three-level flag per §5 step 4 |
| `peerGroupWeakMinPeers` | 3 | PRD pipeline node 5 threshold |
| `trackRecord.maxHaircut` | 0.5 | Caps the suggested base-case haircut at 50% however biased the consensus has been |

## Design decisions worth restating

- **`EngineInput` is NOT `CanonicalAnnualFinancials`.** The engine's own `CompanyFinancialsInput`
  shape is deliberately decoupled from `sources/domain/models` (the ingestion BC's wire model) —
  the core must stay usable from a flat, self-contained golden fixture without pulling in
  `AssetId`/source-provenance concerns irrelevant to calculation.
- **Verdict boundary convention**: at an EXACT threshold (e.g. score `= 0.10`), the more extreme
  band wins (`OVERVALUED`, not `FAIRLY_VALUED`). See `classifyVerdict`'s JSDoc in `baremo.ts`.
- **Rounding happens once**, at the composite score's own final-result boundary inside
  `computeBaremo` — an unrounded IEEE-754 sum can land a hair past an exact boundary
  (`-0.30000000000000004`) and misclassify a case that is mathematically exactly on the line.
- **Debt penalty is a single company-level scalar** added to the weighted average AFTER the
  per-multiple gaps and growth adjustment — not applied per multiple (§4's 5 steps are strictly
  ordered: gap → growth adjust → debt penalty → weighted average → classify).
- **`computeStudyDelta`'s attribution is a coarse heuristic**, not a counterfactual re-run of the
  baremo with mixed old/new inputs — see the JSDoc on `StudyDeltaAttribution`.

## Golden datasets — regeneration procedure

Located in `__fixtures__/`. Three profiles:

- **(a) `golden-aapl.fixture.ts`** — real AAPL + 8 real active peers (GOOGL, META, MSFT, NVDA,
  NXT, RIME, SONY, TSM), fundamentals and analyst estimates exported from BD dev (`aurora-prostgres`
  / `aurora-catalyst-dev`) via `psql -c "select json_agg(row_to_json(t)) from (...) t"`. Market
  snapshots (price/marketCap) are AUTHORED/FROZEN — the DB has no live price table (that is
  `ProfileProvider`'s job, out of ingestion scope). RIME (real peer) has negative EBITDA/FCF/EPS,
  exercising weight redistribution organically. SONY (JPY) and TSM (TWD) report in their native
  currencies as ingested — since Fase 2b (`ENGINE_VERSION` `1.1.0`) every point carries an
  explicit `currency`/`fxRate` and `market-share`'s revenue sum is CURRENCY-NORMALIZED (frozen,
  documented-plausible FX rates for SONY/TSM — see the fixture's own doc comment for the table
  and the independent recomputation of the expected shares). The other 4 scored multiples remain
  ratio-based and currency-invariant, unaffected by the bump.
- **(b) `golden-no-earnings.fixture.ts`** — synthetic hyper-growth company with negative
  EBITDA/FCF but a POSITIVE forward EPS estimate (a realistic "path to breakeven" story):
  exercises redistribution with a RATED (not NOT_RATED) result.
- **(c) `golden-microcap-no-estimates.fixture.ts`** — synthetic PROFITABLE micro-cap with
  `estimateVintages: []`: exercises "no estimates degrades the fair-value range only, the score
  stays intact" (design D5).

To regenerate after a deliberate formula/parameter change:

1. Bump `ENGINE_VERSION`.
2. Run `cd backend && npx jest --testPathPatterns=gap-finder/engine/domain/__fixtures__` — it will
   fail with the OLD expected values.
3. Recompute the expected values independently (median/CAGR/gap arithmetic by hand, or a
   from-scratch verification script — never by reading the new implementation's output and
   pasting it back without cross-checking the arithmetic).
4. Update `golden-datasets.spec.ts`'s `toBeCloseTo(...)` literals to the new expected values.
5. Re-run — green confirms the recalibration lands where intended.

## Test runner

```
cd backend && npx jest --testPathPatterns=gap-finder
```

(The `pnpm --filter aurora-back test -- --testPathPattern` form does NOT work with Jest 30 — pnpm
injects the `--` literal and the flag is plural in this Jest version.)

e2e auth smoke (401/403 on `/gap-finder/engine/compute`, separate Jest project):

```
cd backend && npx jest --config ./test/jest-e2e.json --testPathPatterns=gap-finder
```

## Permissions (seeded, manual role assignment)

`gapFinder.engine.access` / `gapFinder.engine.create` are seeded in `gap-finder.seed.ts` with
`roleIds: []` by convention (role↔permission assignment is manual via the IAM panel — see
`iam-bootstrap.seeder.ts` and prior BCs' seeds). No role is granted either permission by default.
