import { buildCanonicalFxRate } from './canonical-fx-rate.model';

describe('buildCanonicalFxRate', () => {
  const validInput = {
    baseCurrency: 'eur',
    quoteCurrency: 'usd',
    rateDate: '2023-09-29',
    rate: 1.0567,
    source: 'fred',
  };

  it('builds a canonical fx rate with uppercased currency codes', () => {
    const result = buildCanonicalFxRate(validInput);

    expect(result).toEqual({
      baseCurrency: 'EUR',
      quoteCurrency: 'USD',
      rateDate: '2023-09-29',
      rate: 1.0567,
      source: 'fred',
    });
  });

  it('throws when baseCurrency is empty', () => {
    expect(() => buildCanonicalFxRate({ ...validInput, baseCurrency: '  ' })).toThrow(
      /baseCurrency/i,
    );
  });

  it('throws when quoteCurrency is empty', () => {
    expect(() => buildCanonicalFxRate({ ...validInput, quoteCurrency: '  ' })).toThrow(
      /quoteCurrency/i,
    );
  });

  it('throws when rateDate is not an ISO date (yyyy-MM-dd)', () => {
    expect(() => buildCanonicalFxRate({ ...validInput, rateDate: '09/29/2023' })).toThrow(
      /rateDate/i,
    );
  });

  it('throws when rate is not a positive finite number', () => {
    expect(() => buildCanonicalFxRate({ ...validInput, rate: 0 })).toThrow(/rate/i);
    expect(() => buildCanonicalFxRate({ ...validInput, rate: -1 })).toThrow(/rate/i);
    expect(() => buildCanonicalFxRate({ ...validInput, rate: NaN })).toThrow(/rate/i);
  });

  it('throws when source is empty', () => {
    expect(() => buildCanonicalFxRate({ ...validInput, source: '  ' })).toThrow(/source/i);
  });
});
