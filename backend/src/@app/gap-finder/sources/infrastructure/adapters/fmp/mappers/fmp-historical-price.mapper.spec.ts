import historicalMarketCap from '../__fixtures__/historical-market-cap.json';
import historicalPriceEod from '../__fixtures__/historical-price-eod.json';
import { mapFmpHistoricalPrices } from './fmp-historical-price.mapper';

describe('mapFmpHistoricalPrices', () => {
  it('maps one CanonicalHistoricalPrice per EOD row', () => {
    const result = mapFmpHistoricalPrices(historicalPriceEod, historicalMarketCap, 'fmp');

    expect(result).toHaveLength(historicalPriceEod.length);
    for (const row of result) {
      expect(row.source).toBe('fmp');
    }
  });

  it('aligns marketCap BY DATE from the separate market-cap series (D7)', () => {
    const result = mapFmpHistoricalPrices(historicalPriceEod, historicalMarketCap, 'fmp');

    const latest = result.find((row) => row.priceDate === '2023-09-29')!;
    expect(latest.close).toBe(171.21);
    expect(latest.marketCap).toBe(2670779095140);
  });

  it('reads `close` from the real /historical-price-eod/full wire shape, ignoring open/high/low/volume/vwap/change', () => {
    // Fixture rows carry the full EOD shape FMP actually returns; the mapper consumes only `close`.
    const result = mapFmpHistoricalPrices(historicalPriceEod, historicalMarketCap, 'fmp');

    const row = result.find((r) => r.priceDate === '2023-09-28')!;
    expect(row.close).toBe(170.69);
    // Nothing from the full shape leaks into the canonical row beyond the documented fields.
    expect(Object.keys(row).sort()).toEqual(['close', 'marketCap', 'priceDate', 'source'].sort());
  });

  it('leaves marketCap undefined for a priceDate the market-cap series does not cover (D7 — no fabrication)', () => {
    const result = mapFmpHistoricalPrices(historicalPriceEod, historicalMarketCap, 'fmp');

    // 2023-09-27 is a NON-terminal date (neither the newest nor the oldest EOD row) with an EOD
    // close but no market-cap fixture entry — pins the join on `date`, not on array position.
    const middle = result.find((row) => row.priceDate === '2023-09-27')!;
    expect(middle.close).toBe(170.43);
    expect(middle.marketCap).toBeUndefined();
  });

  it('does NOT shift market-cap values across dates when a non-terminal date is missing (date-keyed join, not a positional zip)', () => {
    // Fixture layout: EOD has 5 dates (29,28,27,26,25); market-cap has 4 (29,28,26,25 — 27
    // missing). A `map((row, i) => capRows[i])` positional zip would misalign every row from the
    // missing index onward: 27→(26's cap), 26→(25's cap), 25→undefined. The date-keyed Map join
    // must instead give each date its OWN cap (or undefined only for 27).
    const result = mapFmpHistoricalPrices(historicalPriceEod, historicalMarketCap, 'fmp');

    const sep26 = result.find((row) => row.priceDate === '2023-09-26')!;
    const sep25 = result.find((row) => row.priceDate === '2023-09-25')!;

    expect(sep26.marketCap).toBe(2682478670640);
    expect(sep25.marketCap).toBe(2650000000000);
  });

  it('returns an empty array when the EOD series is empty, regardless of market-cap coverage', () => {
    expect(mapFmpHistoricalPrices([], historicalMarketCap, 'fmp')).toEqual([]);
  });

  it('ignores a market-cap row whose date has no matching EOD row', () => {
    const extraMarketCap = [
      ...historicalMarketCap,
      { symbol: 'AAPL', date: '2023-10-02', marketCap: 999 },
    ];

    const result = mapFmpHistoricalPrices(historicalPriceEod, extraMarketCap, 'fmp');

    expect(result.map((row) => row.priceDate)).not.toContain('2023-10-02');
    expect(result).toHaveLength(historicalPriceEod.length);
  });
});
