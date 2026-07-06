import { buildCanonicalHistoricalPrice } from './canonical-historical-price.model';

describe('buildCanonicalHistoricalPrice', () => {
  const validInput = {
    priceDate: '2023-09-29',
    close: 174.79,
    marketCap: 2_735_000_000_000,
    source: 'fmp',
  };

  it('builds a canonical historical price row', () => {
    const result = buildCanonicalHistoricalPrice(validInput);

    expect(result).toEqual({
      priceDate: '2023-09-29',
      close: 174.79,
      marketCap: 2_735_000_000_000,
      source: 'fmp',
    });
  });

  it('builds without marketCap — nullable when the source has no coverage for that date (D7)', () => {
    const result = buildCanonicalHistoricalPrice({ ...validInput, marketCap: undefined });

    expect(result.marketCap).toBeUndefined();
  });

  it('throws when priceDate is not an ISO date (yyyy-MM-dd)', () => {
    expect(() => buildCanonicalHistoricalPrice({ ...validInput, priceDate: '09/29/2023' })).toThrow(
      /priceDate/i,
    );
  });

  it('throws when close is not a positive finite number', () => {
    expect(() => buildCanonicalHistoricalPrice({ ...validInput, close: 0 })).toThrow(/close/i);
    expect(() => buildCanonicalHistoricalPrice({ ...validInput, close: -1 })).toThrow(/close/i);
    expect(() => buildCanonicalHistoricalPrice({ ...validInput, close: NaN })).toThrow(/close/i);
  });

  it('throws when marketCap is provided but not a positive finite number', () => {
    expect(() => buildCanonicalHistoricalPrice({ ...validInput, marketCap: 0 })).toThrow(
      /marketCap/i,
    );
    expect(() => buildCanonicalHistoricalPrice({ ...validInput, marketCap: -1 })).toThrow(
      /marketCap/i,
    );
    expect(() => buildCanonicalHistoricalPrice({ ...validInput, marketCap: NaN })).toThrow(
      /marketCap/i,
    );
  });

  it('throws when source is empty', () => {
    expect(() => buildCanonicalHistoricalPrice({ ...validInput, source: '  ' })).toThrow(/source/i);
  });
});
