import {
  SourceDownError,
  SourceNotFoundError,
  SourceRateLimitedError,
} from '@app/gap-finder/sources/domain/errors';
import { Test } from '@nestjs/testing';
import { CAPABILITY, HEALTH_STATUS } from '../../ports';
import analystEstimates from './__fixtures__/analyst-estimates.json';
import balanceSheets from './__fixtures__/balance-sheet-statement.json';
import cashFlows from './__fixtures__/cash-flow-statement.json';
import incomeStatements from './__fixtures__/income-statement.json';
import keyMetrics from './__fixtures__/key-metrics.json';
import profile from './__fixtures__/profile.json';
import stockPeers from './__fixtures__/stock-peers.json';
import { FmpHttpClient } from './fmp-http.client';
import { FmpAdapter } from './fmp.adapter';

function buildEndpointRouter() {
  return jest.fn((path: string) => {
    if (path === '/income-statement') return Promise.resolve(incomeStatements);
    if (path === '/balance-sheet-statement') return Promise.resolve(balanceSheets);
    if (path === '/cash-flow-statement') return Promise.resolve(cashFlows);
    if (path === '/key-metrics') return Promise.resolve(keyMetrics);
    if (path === '/analyst-estimates') return Promise.resolve(analystEstimates);
    if (path === '/stock-peers') return Promise.resolve(stockPeers);
    if (path === '/profile') return Promise.resolve(profile);
    throw new Error(`Unexpected path in test router: ${path}`);
  });
}

describe('FmpAdapter', () => {
  let adapter: FmpAdapter;
  let clientGet: jest.Mock;

  beforeEach(async () => {
    clientGet = buildEndpointRouter();
    const moduleRef = await Test.createTestingModule({
      providers: [FmpAdapter, { provide: FmpHttpClient, useValue: { get: clientGet } }],
    }).compile();

    adapter = moduleRef.get(FmpAdapter);
  });

  it('declares id and the 4 capabilities it implements today', () => {
    expect(adapter.id).toBe('fmp');
    expect(adapter.capabilities).toEqual([
      CAPABILITY.FUNDAMENTALS,
      CAPABILITY.ESTIMATES,
      CAPABILITY.PEERS,
      CAPABILITY.PROFILE,
    ]);
  });

  describe('healthcheck() — real probe, design D1 (add-gap-finder-system-health)', () => {
    it('probes GET /profile?symbol=AAPL and reports HEALTHY on a well-formed response', async () => {
      await expect(adapter.healthcheck()).resolves.toBe(HEALTH_STATUS.HEALTHY);
      expect(clientGet).toHaveBeenCalledWith('/profile', { symbol: 'AAPL' }, 'AAPL');
    });

    it('reports DEGRADED when the probe is rate-limited', async () => {
      clientGet.mockImplementation(() => Promise.reject(new SourceRateLimitedError('fmp')));
      await expect(adapter.healthcheck()).resolves.toBe(HEALTH_STATUS.DEGRADED);
    });

    it('reports DEGRADED when AAPL (a known-good ticker) comes back not-found (anomalous)', async () => {
      clientGet.mockImplementation(() => Promise.reject(new SourceNotFoundError('fmp', 'AAPL')));
      await expect(adapter.healthcheck()).resolves.toBe(HEALTH_STATUS.DEGRADED);
    });

    it('reports DOWN when the source is unreachable', async () => {
      clientGet.mockImplementation(() => Promise.reject(new SourceDownError('fmp')));
      await expect(adapter.healthcheck()).resolves.toBe(HEALTH_STATUS.DOWN);
    });

    it('reports DOWN on any unexpected error (never fabricates HEALTHY)', async () => {
      clientGet.mockImplementation(() => Promise.reject(new Error('boom')));
      await expect(adapter.healthcheck()).resolves.toBe(HEALTH_STATUS.DOWN);
    });
  });

  it('sends the ticker as the stable-API symbol query param, never in the path', async () => {
    await adapter.getAnnualFinancials({ ticker: 'AAPL' }, 10);

    for (const [path, params] of clientGet.mock.calls) {
      expect(path).not.toContain('AAPL');
      expect(params.symbol).toBe('AAPL');
    }
  });

  it('getAnnualFinancials composes the client + mapper into 10 canonical rows', async () => {
    const result = await adapter.getAnnualFinancials({ ticker: 'AAPL' }, 10);

    expect(result).toHaveLength(10);
    expect(result[0].assetId.ticker).toBe('AAPL');
    expect(result[0].source).toBe('fmp');
  });

  it('asOf excludes every row whose filingDate is later than the given date (FR-31)', async () => {
    const allRows = await adapter.getAnnualFinancials({ ticker: 'AAPL' }, 10);
    const sortedByFilingDate = [...allRows].sort((a, b) =>
      a.filingDate.localeCompare(b.filingDate),
    );
    const cutoff = sortedByFilingDate[4].filingDate;

    const filtered = await adapter.getAnnualFinancials({ ticker: 'AAPL' }, 10, new Date(cutoff));

    expect(filtered.length).toBeLessThan(allRows.length);
    expect(filtered.every((row) => row.filingDate <= cutoff)).toBe(true);
  });

  it('getEstimates composes the client + mapper', async () => {
    const result = await adapter.getEstimates({ ticker: 'AAPL' });
    expect(result).toHaveLength(analystEstimates.length);
    expect(result[0].assetId.ticker).toBe('AAPL');
  });

  it('getPeers composes the client + mapper', async () => {
    const result = await adapter.getPeers({ ticker: 'AAPL' });
    expect(result).toEqual(
      stockPeers.map((peer) => expect.objectContaining({ ticker: peer.symbol })),
    );
  });

  it('getProfile composes the client + mapper', async () => {
    const result = await adapter.getProfile({ ticker: 'AAPL' });
    expect(result.assetId.ticker).toBe('AAPL');
    expect(result.name).toBe(profile[0].companyName);
  });
});
