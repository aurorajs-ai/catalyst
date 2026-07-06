import { SourceNotFoundError } from '@app/gap-finder/sources/domain/errors';
import { Test } from '@nestjs/testing';
import { CAPABILITY, HEALTH_STATUS } from '../../ports';
import eurUsdObservations from './__fixtures__/fx-observations-eur-usd.json';
import jpyUsdObservations from './__fixtures__/fx-observations-jpy-usd.json';
import { FredHttpClient } from './fred-http.client';
import { FredAdapter } from './fred.adapter';

function buildSeriesRouter() {
  return jest.fn((_path: string, params: Record<string, unknown>) => {
    if (params.series_id === 'DEXUSEU') return Promise.resolve(eurUsdObservations);
    if (params.series_id === 'DEXJPUS') return Promise.resolve(jpyUsdObservations);
    throw new Error(`Unexpected series_id in test router: ${String(params.series_id)}`);
  });
}

describe('FredAdapter', () => {
  let adapter: FredAdapter;
  let clientGet: jest.Mock;

  beforeEach(async () => {
    clientGet = buildSeriesRouter();
    const moduleRef = await Test.createTestingModule({
      providers: [FredAdapter, { provide: FredHttpClient, useValue: { get: clientGet } }],
    }).compile();

    adapter = moduleRef.get(FredAdapter);
  });

  it('declares id and the single capability it implements (macro-series, FX only)', () => {
    expect(adapter.id).toBe('fred');
    expect(adapter.capabilities).toEqual([CAPABILITY.MACRO_SERIES]);
  });

  it('healthcheck() reports UNKNOWN — runtime wiring deferred, same as FMP (FR-36)', async () => {
    await expect(adapter.healthcheck()).resolves.toBe(HEALTH_STATUS.UNKNOWN);
  });

  it('resolves a USD_PER_FOREIGN pair (EUR/USD) straight through', async () => {
    const result = await adapter.getFxRate('EUR', 'USD', '2023-09-29');

    expect(result).toEqual({
      baseCurrency: 'EUR',
      quoteCurrency: 'USD',
      rateDate: '2023-09-29',
      rate: 1.0567,
      source: 'fred',
    });
    expect(clientGet).toHaveBeenCalledWith(
      '/series/observations',
      expect.objectContaining({ series_id: 'DEXUSEU' }),
      'EUR/USD',
    );
  });

  it('resolves a FOREIGN_PER_USD pair (JPY/USD) INVERTED', async () => {
    const result = await adapter.getFxRate('jpy', 'usd', '2023-09-29');

    expect(result.baseCurrency).toBe('JPY');
    expect(result.quoteCurrency).toBe('USD');
    expect(result.rate).toBeCloseTo(1 / 149.32, 10);
  });

  it('rejects a quote currency other than USD (FRED only publishes vs-USD series here)', async () => {
    await expect(adapter.getFxRate('EUR', 'GBP', '2023-09-29')).rejects.toBeInstanceOf(
      SourceNotFoundError,
    );
    expect(clientGet).not.toHaveBeenCalled();
  });

  it('rejects a base currency FRED does not cover in FRED_FX_SERIES', async () => {
    await expect(adapter.getFxRate('XYZ', 'USD', '2023-09-29')).rejects.toBeInstanceOf(
      SourceNotFoundError,
    );
    expect(clientGet).not.toHaveBeenCalled();
  });
});
