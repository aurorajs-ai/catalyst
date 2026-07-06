import { SourceNotFoundError } from '@app/gap-finder/sources/domain/errors';
import { mapFredFxObservations, resolveFredSeries } from './fred-fx.mapper';
import { FredObservationDto } from './fred-wire.types';

describe('resolveFredSeries', () => {
  it('resolves EUR to DEXUSEU, quoted USD-per-foreign', () => {
    expect(resolveFredSeries('eur')).toEqual({ seriesId: 'DEXUSEU', direction: 'USD_PER_FOREIGN' });
  });

  it('resolves JPY to DEXJPUS, quoted foreign-per-USD', () => {
    expect(resolveFredSeries('JPY')).toEqual({
      seriesId: 'DEXJPUS',
      direction: 'FOREIGN_PER_USD',
    });
  });

  it('returns undefined for a currency FRED does not cover here', () => {
    expect(resolveFredSeries('XYZ')).toBeUndefined();
  });
});

describe('mapFredFxObservations', () => {
  // EUR/USD — DEXUSEU is already "USD per 1 EUR", no inversion needed.
  const eurUsdObservations: FredObservationDto[] = [
    { date: '2023-09-27', value: '1.0589' },
    { date: '2023-09-28', value: '1.0534' },
    { date: '2023-09-29', value: '1.0567' },
  ];

  it('USD_PER_FOREIGN series map straight through — rate = the wire value', () => {
    const result = mapFredFxObservations(
      eurUsdObservations,
      'EUR',
      'USD',
      'USD_PER_FOREIGN',
      '2023-09-29',
    );

    expect(result).toEqual({
      baseCurrency: 'EUR',
      quoteCurrency: 'USD',
      rateDate: '2023-09-29',
      rate: 1.0567,
      source: 'fred',
    });
  });

  // JPY/USD — DEXJPUS is "JPY per 1 USD" (e.g. 149.32), so the mapper must INVERT to get
  // "USD per 1 JPY" (base=JPY, quote=USD) — this is the F2 direction gotcha.
  const jpyUsdObservations: FredObservationDto[] = [
    { date: '2023-09-27', value: '148.83' },
    { date: '2023-09-28', value: '.' }, // FRED's literal missing-day marker
    { date: '2023-09-29', value: '149.32' },
  ];

  it('FOREIGN_PER_USD series are INVERTED — rate = 1 / wire value', () => {
    const result = mapFredFxObservations(
      jpyUsdObservations,
      'JPY',
      'USD',
      'FOREIGN_PER_USD',
      '2023-09-29',
    );

    expect(result.rate).toBeCloseTo(1 / 149.32, 10);
    expect(result.rateDate).toBe('2023-09-29');
  });

  it('skips the literal "." missing-day marker and picks the most recent VALID observation ≤ date', () => {
    const result = mapFredFxObservations(
      jpyUsdObservations,
      'JPY',
      'USD',
      'FOREIGN_PER_USD',
      '2023-09-28', // the 28th is '.' — must fall back to the 27th, never look ahead to the 29th
    );

    expect(result.rateDate).toBe('2023-09-27');
    expect(result.rate).toBeCloseTo(1 / 148.83, 10);
  });

  it('throws SourceNotFoundError when no observation exists on or before the date', () => {
    expect(() =>
      mapFredFxObservations(jpyUsdObservations, 'JPY', 'USD', 'FOREIGN_PER_USD', '2020-01-01'),
    ).toThrow(SourceNotFoundError);
  });
});
