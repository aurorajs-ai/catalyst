import {
  SourceDownError,
  SourceNotFoundError,
  SourceRateLimitedError,
} from '@app/gap-finder/sources/domain/errors';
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

  describe('healthcheck() — real probe, design D1 (add-gap-finder-system-health)', () => {
    it('probes getFxRate(EUR, USD, today) and reports HEALTHY on a well-formed observation', async () => {
      await expect(adapter.healthcheck()).resolves.toBe(HEALTH_STATUS.HEALTHY);
      expect(clientGet).toHaveBeenCalledWith(
        '/series/observations',
        expect.objectContaining({ series_id: 'DEXUSEU' }),
        'EUR/USD',
      );
    });

    it('reports DEGRADED when the probe is rate-limited', async () => {
      clientGet.mockImplementation(() => Promise.reject(new SourceRateLimitedError('fred')));
      await expect(adapter.healthcheck()).resolves.toBe(HEALTH_STATUS.DEGRADED);
    });

    it('reports DEGRADED when EUR/USD (a known-good pair) comes back not-found (anomalous)', async () => {
      clientGet.mockImplementation(() =>
        Promise.reject(new SourceNotFoundError('fred', 'EUR/USD')),
      );
      await expect(adapter.healthcheck()).resolves.toBe(HEALTH_STATUS.DEGRADED);
    });

    it('reports DOWN when the source is unreachable', async () => {
      clientGet.mockImplementation(() => Promise.reject(new SourceDownError('fred')));
      await expect(adapter.healthcheck()).resolves.toBe(HEALTH_STATUS.DOWN);
    });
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
