# FMP adapter — fixtures

## Status: REAL fixtures (captured 2026-07-05, FMP **stable** API, ticker AAPL)

The fixtures under `__fixtures__/` are live responses captured from
`https://financialmodelingprep.com/stable` on **2026-07-05**, key-scrubbed. They replaced an
earlier synthetic set that mimicked the legacy `/api/v3` shape.

**Load-bearing discovery from the capture**: FMP retired the legacy `/api/v3` + `/api/v4`
endpoints for subscriptions created after **2025-08-31** — they return HTTP 403
`"Legacy Endpoint"`. The current wire (stable API) differs from legacy in ways that reshaped
the adapter:

| Divergence | Legacy `/api/v3` (synthetic set) | Stable API (real, current) | Adapter impact |
| --- | --- | --- | --- |
| Base URL + ticker | `/api/v3/<endpoint>/{ticker}` (v4 for peers) | `/stable/<endpoint>?symbol={ticker}` | Single base URL; `symbol` query param everywhere |
| Filing date field | `fillingDate` (typo) | `filingDate` (fixed) | Mapper reads `filingDate` |
| Fiscal year field | `calendarYear` | `fiscalYear` (string) | Renamed |
| Margins | Embedded ratios (`grossProfitRatio`, `ebitdaratio`, `netIncomeRatio`) | GONE | Mapper computes margins from `grossProfit`/`ebitda`/`netIncome` ÷ `revenue` |
| roic/roe in key-metrics | `roic` / `roe` | `returnOnInvestedCapital` / `returnOnEquity` | Renamed; formula fallback intact |
| EBIT | Only `operatingIncome` | Explicit `ebit` field | Mapper uses `ebit` (also for the NOPAT/ROIC fallback) |
| analyst-estimates fields | `estimatedRevenueAvg/High/Low`, `estimatedEpsAvg`, `numberAnalystEstimatedRevenue` | `revenueAvg/High/Low`, `epsAvg`, `numAnalystsRevenue` | Renamed |
| stock-peers shape | `[{ symbol, peersList: [...] }]` | One object PER peer: `[{ symbol, companyName, price, mktCap }]` | Peers mapper flattens `symbol` per entry |
| profile | `mktCap`, `exchangeShortName` | `marketCap`, `exchange`/`exchangeFullName` | No impact (fields unused); `fiscalYearEnd` still absent — stays `undefined` (nullable in `GapFinderCompanyFieldSchema`) |

## Fixture files

| File | Endpoint (stable API) | Notes |
| --- | --- | --- |
| `income-statement.json` | `GET /stable/income-statement?symbol=AAPL&period=annual&limit=10` | 10 FY, descending (2025→2016) |
| `balance-sheet-statement.json` | `GET /stable/balance-sheet-statement?symbol=AAPL&period=annual&limit=10` | 10 FY |
| `cash-flow-statement.json` | `GET /stable/cash-flow-statement?symbol=AAPL&period=annual&limit=10` | 10 FY |
| `key-metrics.json` | `GET /stable/key-metrics?symbol=AAPL&period=annual&limit=10` | 10 FY — the mapper's roic/roe fallback is exercised in tests by filtering a year out |
| `analyst-estimates.json` | `GET /stable/analyst-estimates?symbol=AAPL&period=annual&page=0&limit=10` | 10 forward vintages (2030→2021 targets) |
| `stock-peers.json` | `GET /stable/stock-peers?symbol=AAPL` | 9 peers, one object each |
| `profile.json` | `GET /stable/profile?symbol=AAPL` | Single entry |
| `quarantine/*.json` | n/a (synthetic canonical rows) | One fixture per G3 quarantine rule — already shaped as `CanonicalAnnualFinancials[]` (post-mapping), consumed by `quarantine-rules.spec.ts`; intentionally synthetic |
| `historical-price-eod.json` | `GET /stable/historical-price-eod?symbol=AAPL&from=&to=` | **SYNTHETIC** (see below) — 5 trading days, descending |
| `historical-market-cap.json` | `GET /stable/historical-market-capitalization?symbol=AAPL&from=&to=` | **SYNTHETIC** — deliberately missing the oldest date, to exercise the "no coverage → undefined" branch (D7) |

### `historical-price-eod` / `historical-market-capitalization` — SYNTHETIC (add-gap-finder-historical-price, Fase 3b-i)

Unlike the fixtures above (real, captured 2026-07-05), `historical-price-eod.json` and
`historical-market-cap.json` are **hand-authored**, following the FRED adapter's precedent
(`../fred/README.md` "Status: SYNTHETIC fixtures"): this change's implementer had no
`FMP_API_KEY` access and could not perform live network I/O (TDD offline, zero network calls).
They exist to drive `fmp-historical-price.mapper.spec.ts` and `fmp-historical-price.adapter.spec.ts`
without a live key. Group 7 (live smoke, out of this implementer's scope) is the first point a
real capture happens — when it does, replace these two files following the capture procedure
below and keep the shape (`FmpHistoricalPriceEodDto` / `FmpHistoricalMarketCapDto` in
`mappers/fmp-wire.types.ts`).

```bash
export FMP_API_KEY="<your-key>"   # or read it from backend/.env without echoing it
TICKER=AAPL
BASE=https://financialmodelingprep.com/stable
OUT=backend/src/@app/gap-finder/sources/infrastructure/adapters/fmp/__fixtures__
FROM=2023-09-25
TO=2023-09-29

curl -s "$BASE/historical-price-eod?symbol=$TICKER&from=$FROM&to=$TO&apikey=$FMP_API_KEY" \
  | sed "s/$FMP_API_KEY/SCRUBBED/g" > "$OUT/historical-price-eod.json"

curl -s "$BASE/historical-market-capitalization?symbol=$TICKER&from=$FROM&to=$TO&apikey=$FMP_API_KEY" \
  | sed "s/$FMP_API_KEY/SCRUBBED/g" > "$OUT/historical-market-cap.json"
```

## Capture procedure (re-capture / other tickers)

Reference ticker: `AAPL`. Never commit the key — every response is scrubbed before saving.

```bash
export FMP_API_KEY="<your-key>"   # or read it from backend/.env without echoing it
TICKER=AAPL
BASE=https://financialmodelingprep.com/stable
OUT=backend/src/@app/gap-finder/sources/infrastructure/adapters/fmp/__fixtures__

for EP in income-statement balance-sheet-statement cash-flow-statement key-metrics; do
  curl -s "$BASE/$EP?symbol=$TICKER&period=annual&limit=10&apikey=$FMP_API_KEY" \
    | sed "s/$FMP_API_KEY/SCRUBBED/g" > "$OUT/$EP.json"
  sleep 2   # respect the plan's rate limit
done

curl -s "$BASE/analyst-estimates?symbol=$TICKER&period=annual&page=0&limit=10&apikey=$FMP_API_KEY" \
  | sed "s/$FMP_API_KEY/SCRUBBED/g" > "$OUT/analyst-estimates.json"

curl -s "$BASE/stock-peers?symbol=$TICKER&apikey=$FMP_API_KEY" \
  | sed "s/$FMP_API_KEY/SCRUBBED/g" > "$OUT/stock-peers.json"

curl -s "$BASE/profile?symbol=$TICKER&apikey=$FMP_API_KEY" \
  | sed "s/$FMP_API_KEY/SCRUBBED/g" > "$OUT/profile.json"
```

The `sed` scrub is a last-resort belt: FMP does not echo the key back in response bodies, but
scrubbing keeps the procedure safe even if a future endpoint changes that.

## Known deferred item (Fase 2b)

`SourceAdapter.healthcheck()` is part of the contract (see `../ports/source-adapter.port.ts`)
but is NOT wired to any runtime scheduler or endpoint in this change — FR-36 runtime
healthchecks are a Fase 2b non-goal (see `design.md` "Risks / Trade-offs"). The `fmp` row
seeded into `sourceRegistry` carries `health: UNKNOWN` to make this deferral visible in data
rather than silently promising a live status.
