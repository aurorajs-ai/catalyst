# FRED adapter — FX rates only

FRED (Federal Reserve Economic Data, St. Louis Fed) enters gap-finder EXCLUSIVELY as an FX
provider (`CAPABILITY.MACRO_SERIES`, port `FxRateProvider`) — proposal §"FRED entra EXCLUSIVAMENTE
como proveedor de tipos de cambio". A general macro-series store (rates, GDP) is deferred to
Fase 4. The adapter/client structure is a 1:1 clone of `../fmp/` — see that README for the shared
resiliency rationale (backoff, inert-without-key, typed error mapping).

## Status: SYNTHETIC fixtures (Fase 2b authoring — no live capture yet)

Unlike the FMP fixtures (real, captured 2026-07-05), the fixtures under `__fixtures__/` are
**hand-authored**, shaped exactly like FRED's real wire envelope. They exist to drive the adapter
and mapper tests offline (TDD, zero network I/O) without requiring `FRED_API_KEY` in CI. Group 8
(backfill, out of this change's scope) is the first point a real capture happens against a live
key; when it does, replace these files following the capture procedure below and keep the shape.

## The direction gotcha (load-bearing — read before touching `mappers/fred-fx.mapper.ts`)

FRED's daily FX series are **not quoted in a uniform direction**. Two families exist:

| Family | Example | Meaning | Direction constant |
| --- | --- | --- | --- |
| `DEXUS<CCY>` | `DEXUSEU` (Euro), `DEXUSUK` (Pound), `DEXUSAL` (AUD), `DEXUSNZ` (NZD) | "U.S. Dollars to One `<CCY>`" — value IS already USD per 1 foreign unit | `USD_PER_FOREIGN` |
| `DEX<CCY>US` | `DEXJPUS` (Yen), `DEXTAUS` (Taiwan $), `DEXCHUS` (Yuan), `DEXCAUS` (CAD) | "`<CCY>` to One U.S. Dollar" — value is FOREIGN units per 1 USD, must be INVERTED | `FOREIGN_PER_USD` |

`FRED_FX_SERIES` in `mappers/fred-fx.mapper.ts` records, per currency, which family its series
belongs to. `mapFredFxObservations` always returns a `CanonicalFxRate` in the FIXED
`base → quote` direction the caller asked for (`getFxRate(base, quote, date)`) — the mapper
inverts `FOREIGN_PER_USD` series (`rate = 1 / wireValue`) and passes `USD_PER_FOREIGN` series
straight through. Getting this backwards silently produces a rate ~150x off for JPY or ~30x off
for TWD — exactly the kind of error §7's market-share fix exists to prevent, so do not "simplify"
this table without re-verifying each series' direction against the FRED series page.

This adapter only serves `quote === 'USD'` (FRED does not publish direct cross-rates between two
non-USD currencies) — a documented limitation matching Fase 2b's `COMPARISON_CURRENCY` default.

## Missing-day marker

FRED publishes business days only. A day with no observation (weekend, US federal holiday) comes
back with the literal string `"."` as `value`, never a numeric string or `null`. The mapper
filters these out before picking "the most recent observation on or before the requested date"
(design D3's point-in-time rule) — this is what makes a Saturday fiscal close resolve to the
prior Friday's rate instead of throwing or returning garbage.

## Fixture files

| File | Series | Notes |
| --- | --- | --- |
| `fx-observations-eur-usd.json` | `DEXUSEU` | `USD_PER_FOREIGN` — straight-through case |
| `fx-observations-jpy-usd.json` | `DEXJPUS` | `FOREIGN_PER_USD` — inversion case; includes two `"."` missing-day rows |

## Capture procedure (for the first real capture, Group 8)

Reference pair: `EUR/USD` (`DEXUSEU`), `JPY/USD` (`DEXJPUS`). Never commit the key.

```bash
export FRED_API_KEY="<your-key>"
BASE=https://api.stlouisfed.org/fred
OUT=backend/src/@app/gap-finder/sources/infrastructure/adapters/fred/__fixtures__

for SERIES in DEXUSEU DEXJPUS; do
  curl -s "$BASE/series/observations?series_id=$SERIES&api_key=$FRED_API_KEY&file_type=json&sort_order=desc&limit=10" \
    | sed "s/$FRED_API_KEY/SCRUBBED/g" > "$OUT/${SERIES}.json"
done
```

FRED does not echo the key back in response bodies, but the `sed` scrub is a belt-and-suspenders
step, same rationale as the FMP procedure.

## Known deferred item (Fase 2b)

Same as FMP: `SourceAdapter.healthcheck()` is part of the contract but not wired to any runtime
scheduler (FR-36, non-goal). The `fred` row seeded into `sourceRegistry` carries `health: UNKNOWN`.
