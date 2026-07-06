import { SourceDownError } from '@app/gap-finder/sources/domain/errors';
import { Test } from '@nestjs/testing';
import { CAPABILITY, HEALTH_STATUS } from '../../ports';
import historicalMarketCap from './__fixtures__/historical-market-cap.json';
import historicalPriceEod from './__fixtures__/historical-price-eod.json';
import { FmpHistoricalPriceAdapter } from './fmp-historical-price.adapter';
import { FmpHttpClient } from './fmp-http.client';

function buildEndpointRouter() {
  return jest.fn((path: string) => {
    // The REAL FMP /stable price series lives at /historical-price-eod/full (verified live,
    // 2026-07-06): the bare /historical-price-eod path 404s. This router pins the correct one.
    if (path === '/historical-price-eod/full') return Promise.resolve(historicalPriceEod);
    if (path === '/historical-market-capitalization') return Promise.resolve(historicalMarketCap);
    throw new Error(`Unexpected path in test router: ${path}`);
  });
}

describe('FmpHistoricalPriceAdapter', () => {
  let adapter: FmpHistoricalPriceAdapter;
  let clientGet: jest.Mock;

  beforeEach(async () => {
    clientGet = buildEndpointRouter();
    const moduleRef = await Test.createTestingModule({
      providers: [
        FmpHistoricalPriceAdapter,
        { provide: FmpHttpClient, useValue: { get: clientGet } },
      ],
    }).compile();

    adapter = moduleRef.get(FmpHistoricalPriceAdapter);
  });

  it('declares id "fmp" and the QUOTES capability', () => {
    expect(adapter.id).toBe('fmp');
    expect(adapter.capabilities).toEqual([CAPABILITY.QUOTES]);
  });

  it('healthcheck() reports UNKNOWN — runtime wiring deferred (FR-36)', async () => {
    await expect(adapter.healthcheck()).resolves.toBe(HEALTH_STATUS.UNKNOWN);
  });

  it('fires the TWO downloads (price EOD + market cap) via the stable-API symbol query param, never the path', async () => {
    await adapter.getPriceSeries('AAPL', '2023-09-25', '2023-09-29');

    expect(clientGet).toHaveBeenCalledTimes(2);
    for (const [path, params] of clientGet.mock.calls) {
      expect(path).not.toContain('AAPL');
      expect(params).toMatchObject({ symbol: 'AAPL', from: '2023-09-25', to: '2023-09-29' });
    }
  });

  it('requests the /historical-price-eod/full path (NOT the bare /historical-price-eod, which 404s on the real /stable API)', async () => {
    await adapter.getPriceSeries('AAPL', '2023-09-25', '2023-09-29');

    const paths = clientGet.mock.calls.map(([path]) => path);
    expect(paths).toContain('/historical-price-eod/full');
    expect(paths).not.toContain('/historical-price-eod');
    expect(paths).toContain('/historical-market-capitalization');
  });

  it('merges both downloads into the canonical series (composes the client + mapper)', async () => {
    const result = await adapter.getPriceSeries('AAPL', '2023-09-25', '2023-09-29');

    expect(result).toHaveLength(historicalPriceEod.length);
    const latest = result.find((row) => row.priceDate === '2023-09-29')!;
    expect(latest.close).toBe(171.21);
    expect(latest.marketCap).toBe(2670779095140);
    expect(latest.source).toBe('fmp');
  });

  it('propagates the typed error the client throws — no network I/O of its own, no swallowing (e.g. inert without FMP_API_KEY → SourceDownError)', async () => {
    clientGet.mockRejectedValue(
      new SourceDownError('fmp', new Error('FMP_API_KEY is not configured.')),
    );

    await expect(adapter.getPriceSeries('AAPL', '2023-09-25', '2023-09-29')).rejects.toThrow(
      SourceDownError,
    );
  });
});
