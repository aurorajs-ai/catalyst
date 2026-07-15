import { GapFinderStudyRunStatusEnum } from '@api/graphql';
import { GapFinderGetFxRatesHandler } from '@app/gap-finder/fx-rate';
import { GapFinderGetIngestionQuarantinesHandler } from '@app/gap-finder/ingestion-quarantine';
import { GapFinderGetSourceRegistriesHandler } from '@app/gap-finder/source-registry';
import { GapFinderGetStudyRunsHandler } from '@app/gap-finder/study-run';
import { TOOLS_KEY_VALUE_CONFIG } from '@bridges/tools/key-value/ports';
import { Test } from '@nestjs/testing';
import { SystemHealthHandler } from './system-health.handler';

describe('SystemHealthHandler', () => {
  let handler: SystemHealthHandler;

  const getSourceRegistriesHandler = { main: jest.fn() };
  const getStudyRunsHandler = { main: jest.fn() };
  const getIngestionQuarantinesHandler = { main: jest.fn() };
  const getFxRatesHandler = { main: jest.fn() };
  const keyValueConfig = { getKeyValue: jest.fn(), setKeyValue: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [
        SystemHealthHandler,
        { provide: GapFinderGetSourceRegistriesHandler, useValue: getSourceRegistriesHandler },
        { provide: GapFinderGetStudyRunsHandler, useValue: getStudyRunsHandler },
        {
          provide: GapFinderGetIngestionQuarantinesHandler,
          useValue: getIngestionQuarantinesHandler,
        },
        { provide: GapFinderGetFxRatesHandler, useValue: getFxRatesHandler },
        { provide: TOOLS_KEY_VALUE_CONFIG, useValue: keyValueConfig },
      ],
    }).compile();

    handler = moduleRef.get(SystemHealthHandler);

    getSourceRegistriesHandler.main.mockResolvedValue([]);
    getStudyRunsHandler.main.mockResolvedValue([]);
    getIngestionQuarantinesHandler.main.mockResolvedValue([]);
    getFxRatesHandler.main.mockResolvedValue([]);
    keyValueConfig.getKeyValue.mockResolvedValue(null);
  });

  it('maps source_registry rows into sources[], including a never-checked (UNKNOWN) source honestly', async () => {
    getSourceRegistriesHandler.main.mockResolvedValue([
      {
        code: 'fmp',
        isActive: true,
        health: 'HEALTHY',
        lastHealthcheck: '2026-07-14T06:00:00.000Z',
        lastLatencyMs: 120,
        capabilities: ['fundamentals'],
      },
      {
        code: 'marketaux',
        isActive: false,
        health: 'UNKNOWN',
        lastHealthcheck: null,
        lastLatencyMs: null,
        capabilities: [],
      },
    ]);

    const result = await handler.main();

    expect(result.sources).toHaveLength(2);
    expect(result.sources[1]).toEqual({
      code: 'marketaux',
      isActive: false,
      health: 'UNKNOWN',
      lastHealthcheck: null,
      lastLatencyMs: null,
      capabilities: [],
    });
  });

  it('joins the cron catalogue with the read key-value stamps (a never-run cron is unknown, not absent)', async () => {
    keyValueConfig.getKeyValue.mockImplementation((key: string) => {
      if (key === 'gapFinder.cron.surveillance.lastRunAt') return '2026-07-14T06:00:00.000Z';
      if (key === 'gapFinder.cron.surveillance.lastResult') return 'ok: 1 alerted';
      return null;
    });

    const result = await handler.main();

    expect(result.crons).toHaveLength(4);
    const surveillance = result.crons.find((c) => c.job === 'surveillance');
    expect(surveillance?.lastStatus).toBe('ok');
    const neverRun = result.crons.find((c) => c.job === 'studyRunJanitor');
    expect(neverRun?.lastStatus).toBe('unknown');
    expect(neverRun?.lastRunAt).toBeNull();
  });

  it('queries non-terminal AND failed study_run separately and assembles the pipeline block', async () => {
    getStudyRunsHandler.main.mockImplementation((query: any) => {
      if (query.where.status.in) {
        return Promise.resolve([
          {
            id: 'stuck-1',
            ticker: 'AAPL',
            status: GapFinderStudyRunStatusEnum.RUNNING,
            currentStep: 'CALCULATION',
            updatedAt: new Date(Date.now() - 31 * 60_000).toISOString(),
          },
        ]);
      }
      return Promise.resolve([
        {
          id: 'failed-1',
          finishedAt: new Date().toISOString(),
          error: 'network timeout',
        },
      ]);
    });
    getIngestionQuarantinesHandler.main.mockResolvedValue([
      { ruleViolated: 'revenue must be >= 0', source: 'fmp' },
    ]);
    getFxRatesHandler.main.mockResolvedValue([
      { baseCurrency: 'EUR', quoteCurrency: 'USD', rateDate: '2026-07-14', ingestedAt: 't1' },
    ]);

    const result = await handler.main();

    expect(result.pipeline.stuckRuns).toEqual([
      expect.objectContaining({ id: 'stuck-1', ticker: 'AAPL' }),
    ]);
    expect(result.pipeline.recentFailures).toEqual({ count: 1, lastError: 'network timeout' });
    expect(result.pipeline.quarantine).toEqual({
      total: 1,
      groups: [{ ruleViolated: 'revenue must be >= 0', source: 'fmp', count: 1 }],
    });
    expect(result.pipeline.fxFreshness).toEqual([
      { pair: 'EUR/USD', rateDate: '2026-07-14', ingestedAt: 't1' },
    ]);
  });

  it('bounds the FAILED study_run read to the recent-failures window (judgment-day fix F8 — no unbounded table scan)', async () => {
    await handler.main();

    const failedCall = getStudyRunsHandler.main.mock.calls.find(
      ([query]: [any]) => query?.where?.status?.eq === GapFinderStudyRunStatusEnum.FAILED,
    );
    expect(failedCall).toBeDefined();
    const [query] = failedCall as [any];
    expect(query.where.finishedAt).toEqual({ gte: expect.any(String) });
    // A 7-day-ago cutoff, not an arbitrary/absent bound.
    const cutoffMs = new Date(query.where.finishedAt.gte).getTime();
    const daysAgo = (Date.now() - cutoffMs) / (24 * 60 * 60_000);
    expect(daysAgo).toBeGreaterThan(6.9);
    expect(daysAgo).toBeLessThan(7.1);
  });

  it('bounds the fx_rate read to FX_FRESHNESS_LOOKBACK_DAYS (judgment-day fix F8 — no unbounded table scan)', async () => {
    await handler.main();

    expect(getFxRatesHandler.main).toHaveBeenCalledTimes(1);
    const [query] = getFxRatesHandler.main.mock.calls[0];
    expect(query.where.ingestedAt).toEqual({ gte: expect.any(String) });
    const cutoffMs = new Date(query.where.ingestedAt.gte).getTime();
    const daysAgo = (Date.now() - cutoffMs) / (24 * 60 * 60_000);
    expect(daysAgo).toBeGreaterThan(89.9);
    expect(daysAgo).toBeLessThan(90.1);
  });

  it('an empty pipeline (no runs/quarantine/fx) yields real zeros/empty arrays, never fabricated', async () => {
    const result = await handler.main();

    expect(result.pipeline).toEqual({
      stuckRuns: [],
      recentFailures: { count: 0, lastError: null },
      quarantine: { total: 0, groups: [] },
      fxFreshness: [],
    });
  });
});
