import { buildCanonicalFxRate, CanonicalFxRate } from '@app/gap-finder/sources/domain';
import { SourceNotFoundError } from '@app/gap-finder/sources/domain/errors';
import { FredObservationDto } from './fred-wire.types';

/**
 * FRED FX series direction convention (verified against the FRED series catalog — not uniform!).
 * Most `DEX<CCY>US` series (`DEXJPUS`, `DEXTAUS`, `DEXCHUS`, ...) report FOREIGN currency units
 * per ONE U.S. dollar ("Japanese Yen to One U.S. Dollar" — e.g. ~149 for JPY). A handful of
 * majors are quoted the OTHER way — `DEXUS<CCY>` (`DEXUSEU`, `DEXUSUK`, `DEXUSAL`, `DEXUSNZ`)
 * report U.S. dollars per ONE unit of the foreign currency ("U.S. Dollars to One Euro" — e.g.
 * ~1.06 for EUR). `FRED_FX_SERIES` records, per currency, which shape its series has, so
 * `mapFredFxObservations` always returns a `CanonicalFxRate` in the FIXED base→quote direction
 * the caller asked for (base units → quote units), never the direction FRED happens to publish.
 */
export type FredSeriesDirection = 'FOREIGN_PER_USD' | 'USD_PER_FOREIGN';

export interface FredSeriesDefinition {
  seriesId: string;
  direction: FredSeriesDirection;
}

/** FRED only publishes `<currency>↔USD` series — this adapter serves quote=USD exclusively. */
export const FRED_FX_SERIES: Record<string, FredSeriesDefinition> = {
  EUR: { seriesId: 'DEXUSEU', direction: 'USD_PER_FOREIGN' },
  GBP: { seriesId: 'DEXUSUK', direction: 'USD_PER_FOREIGN' },
  AUD: { seriesId: 'DEXUSAL', direction: 'USD_PER_FOREIGN' },
  NZD: { seriesId: 'DEXUSNZ', direction: 'USD_PER_FOREIGN' },
  JPY: { seriesId: 'DEXJPUS', direction: 'FOREIGN_PER_USD' },
  CHF: { seriesId: 'DEXSZUS', direction: 'FOREIGN_PER_USD' },
  CAD: { seriesId: 'DEXCAUS', direction: 'FOREIGN_PER_USD' },
  CNY: { seriesId: 'DEXCHUS', direction: 'FOREIGN_PER_USD' },
  TWD: { seriesId: 'DEXTAUS', direction: 'FOREIGN_PER_USD' },
  KRW: { seriesId: 'DEXKOUS', direction: 'FOREIGN_PER_USD' },
  INR: { seriesId: 'DEXINUS', direction: 'FOREIGN_PER_USD' },
  MXN: { seriesId: 'DEXMXUS', direction: 'FOREIGN_PER_USD' },
  BRL: { seriesId: 'DEXBZUS', direction: 'FOREIGN_PER_USD' },
  SEK: { seriesId: 'DEXSDUS', direction: 'FOREIGN_PER_USD' },
  NOK: { seriesId: 'DEXNOUS', direction: 'FOREIGN_PER_USD' },
  SGD: { seriesId: 'DEXSIUS', direction: 'FOREIGN_PER_USD' },
  HKD: { seriesId: 'DEXHKUS', direction: 'FOREIGN_PER_USD' },
};

export function resolveFredSeries(currency: string): FredSeriesDefinition | undefined {
  return FRED_FX_SERIES[currency.trim().toUpperCase()];
}

/**
 * Maps a FRED `series/observations` array into a single `CanonicalFxRate` for `(base, quote)` —
 * the most recent VALID (non-`.`) observation dated on or before `onOrBefore` (design D3's
 * "day hábil ≤ fecha" rule; FRED marks non-business days with the literal string `"."`, never
 * a numeric value, so those rows are filtered out before picking the latest one).
 */
export function mapFredFxObservations(
  observations: FredObservationDto[],
  base: string,
  quote: string,
  direction: FredSeriesDirection,
  onOrBefore: string,
): CanonicalFxRate {
  const eligible = observations
    .filter((observation) => observation.value !== '.' && observation.date <= onOrBefore)
    .sort((a, b) => b.date.localeCompare(a.date));

  const latest = eligible[0];

  if (!latest) {
    throw new SourceNotFoundError('fred', `${base}/${quote}`);
  }

  const rawValue = Number(latest.value);
  const rate = direction === 'FOREIGN_PER_USD' ? 1 / rawValue : rawValue;

  return buildCanonicalFxRate({
    baseCurrency: base,
    quoteCurrency: quote,
    rateDate: latest.date,
    rate,
    source: 'fred',
  });
}
