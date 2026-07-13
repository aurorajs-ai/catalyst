import { GapFinderPositionEventKindEnum, GapFinderWatchlistItemStatusEnum } from '@api/graphql';
import { GapFinderGetPositionsHandler } from '@app/gap-finder/position';
import { SourceDownError } from '@app/gap-finder/sources/domain';
import { GAP_FINDER_PROFILE_PROVIDER } from '@app/gap-finder/sources/infrastructure/ports';
import { GapFinderGetStudiesHandler } from '@app/gap-finder/study';
import { GapFinderGetWatchlistItemsHandler } from '@app/gap-finder/watchlist-item';
import { Test } from '@nestjs/testing';
import { SurveillanceSnapshotHandler } from './surveillance-snapshot.handler';

describe('SurveillanceSnapshotHandler', () => {
  let handler: SurveillanceSnapshotHandler;

  const getWatchlistItemsHandler = { main: jest.fn() };
  const getPositionsHandler = { main: jest.fn() };
  const getStudiesHandler = { main: jest.fn() };
  const profileProvider = { getProfile: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [
        SurveillanceSnapshotHandler,
        { provide: GapFinderGetWatchlistItemsHandler, useValue: getWatchlistItemsHandler },
        { provide: GapFinderGetPositionsHandler, useValue: getPositionsHandler },
        { provide: GapFinderGetStudiesHandler, useValue: getStudiesHandler },
        { provide: GAP_FINDER_PROFILE_PROVIDER, useValue: profileProvider },
      ],
    }).compile();

    handler = moduleRef.get(SurveillanceSnapshotHandler);

    getWatchlistItemsHandler.main.mockResolvedValue([]);
    getPositionsHandler.main.mockResolvedValue([]);
    getStudiesHandler.main.mockResolvedValue([]);
    profileProvider.getProfile.mockResolvedValue({ assetId: { ticker: 'AAPL' }, price: 65 });
  });

  it('queries active watchlist entries (WAITING|ALERTED) and OPEN positions with relations', async () => {
    await handler.main();

    const [watchlistQuery] = getWatchlistItemsHandler.main.mock.calls[0];
    expect(watchlistQuery.where.status.in).toEqual(
      expect.arrayContaining([
        GapFinderWatchlistItemStatusEnum.WAITING,
        GapFinderWatchlistItemStatusEnum.ALERTED,
      ]),
    );
    expect(watchlistQuery.relations).toMatchObject({ decision: true, company: true });

    const [positionsQuery] = getPositionsHandler.main.mock.calls[0];
    expect(positionsQuery.where.status.eq).toBe('OPEN');
    expect(positionsQuery.relations).toMatchObject({
      decision: true,
      company: true,
      positionEvents: true,
    });
  });

  it('makes exactly ONE getProfile call per distinct ticker across watchlist AND positions', async () => {
    getWatchlistItemsHandler.main.mockResolvedValue([
      watchlistItem({ id: 'wl-1', companyId: 'c-1', ticker: 'AAPL' }),
      watchlistItem({ id: 'wl-2', companyId: 'c-2', ticker: 'MSFT' }),
    ]);
    getPositionsHandler.main.mockResolvedValue([
      position({ id: 'p-1', companyId: 'c-1', ticker: 'AAPL' }),
    ]);

    await handler.main();

    expect(profileProvider.getProfile).toHaveBeenCalledTimes(2);
  });

  it('evaluates range and kill criteria for a watchlist row using the phase-1 evaluators', async () => {
    getWatchlistItemsHandler.main.mockResolvedValue([
      watchlistItem({
        id: 'wl-1',
        companyId: 'c-1',
        ticker: 'AAPL',
        decision: {
          id: 'decision-1',
          outcome: 'WAIT',
          comment: 'x',
          waitKind: 'VALUATION',
          interestPriceLow: 60,
          interestPriceHigh: 70,
          priceAtDecision: 80,
          killCriteria: [
            {
              criterion: 'ND/EBITDA > 4',
              metric: 'netDebtEbitda',
              threshold: 4,
              direction: 'above',
              auto: true,
            },
          ],
        },
      }),
    ]);
    getStudiesHandler.main.mockResolvedValue([{ id: 'study-1', netDebtEbitda: 5 }]);
    profileProvider.getProfile.mockResolvedValue({ assetId: { ticker: 'AAPL' }, price: 65 });

    const result = await handler.main();

    expect(result.watchlist[0].range).toEqual({ inRange: true, distancePct: expect.any(Number) });
    expect(result.watchlist[0].killCriteria).toEqual([
      expect.objectContaining({ status: 'TRIGGERED' }),
    ]);
    expect(result.watchlist[0].degraded).toBe(false);
    expect(result.watchlist[0].quote).toBe(65);
  });

  it('computes latent P/L for an open position using computeLatentPnl', async () => {
    getPositionsHandler.main.mockResolvedValue([
      position({ id: 'p-1', companyId: 'c-1', ticker: 'AAPL', entryPrice: 40, quantity: 100 }),
    ]);
    profileProvider.getProfile.mockResolvedValue({ assetId: { ticker: 'AAPL' }, price: 44 });

    const result = await handler.main();

    expect(result.positions[0].latentPnl).toEqual({ latentPnl: 400, latentPnlPct: 10 });
  });

  it('degrades ONLY the failing ticker on a source error, without failing the whole query', async () => {
    getWatchlistItemsHandler.main.mockResolvedValue([
      watchlistItem({ id: 'wl-1', companyId: 'c-1', ticker: 'AAPL' }),
      watchlistItem({ id: 'wl-2', companyId: 'c-2', ticker: 'MSFT' }),
    ]);
    profileProvider.getProfile.mockImplementation((assetId: { ticker: string }) => {
      if (assetId.ticker === 'AAPL') {
        return Promise.reject(new SourceDownError('fmp'));
      }
      return Promise.resolve({ assetId, price: 300 });
    });

    const result = await handler.main();

    const aaplRow = result.watchlist.find((row) => row.company.ticker === 'AAPL');
    const msftRow = result.watchlist.find((row) => row.company.ticker === 'MSFT');

    expect(aaplRow?.degraded).toBe(true);
    expect(aaplRow?.quote).toBeNull();
    expect(msftRow?.degraded).toBe(false);
    expect(msftRow?.quote).toBe(300);
  });

  // F4 (judgment-day fix) — a profile resolving successfully but with a `null` price (not just
  // `undefined`) must ALSO degrade the ticker, consistent with `GapFinderSurveillanceService`
  // (the daily cron), which treats `profile.price ?? null` as "no usable quote" regardless of
  // whether the source returned `undefined` or an explicit `null`.
  it('degrades a ticker whose profile resolves with an explicit null price (not just undefined)', async () => {
    getWatchlistItemsHandler.main.mockResolvedValue([
      watchlistItem({ id: 'wl-1', companyId: 'c-1', ticker: 'AAPL' }),
    ]);
    profileProvider.getProfile.mockResolvedValue({ assetId: { ticker: 'AAPL' }, price: null });

    const result = await handler.main();

    const aaplRow = result.watchlist.find((row) => row.company.ticker === 'AAPL');
    expect(aaplRow?.degraded).toBe(true);
    expect(aaplRow?.quote).toBeNull();
  });
});

function watchlistItem(overrides: {
  id: string;
  companyId: string;
  ticker: string;
  decision?: Record<string, unknown>;
}) {
  return {
    id: overrides.id,
    companyId: overrides.companyId,
    company: { id: overrides.companyId, ticker: overrides.ticker },
    decisionId: 'decision-1',
    decision: overrides.decision ?? {
      id: 'decision-1',
      outcome: 'WAIT',
      comment: 'x',
      waitKind: 'TIMING',
      priceAtDecision: 80,
      killCriteria: null,
    },
    status: GapFinderWatchlistItemStatusEnum.WAITING,
    createdAt: '2026-01-01T00:00:00.000Z',
    nextEarnings: null,
    notes: null,
  };
}

function position(overrides: {
  id: string;
  companyId: string;
  ticker: string;
  entryPrice?: number;
  quantity?: number;
}) {
  return {
    id: overrides.id,
    companyId: overrides.companyId,
    company: { id: overrides.companyId, ticker: overrides.ticker },
    decisionId: 'decision-2',
    decision: {
      id: 'decision-2',
      outcome: 'ENTER',
      comment: 'x',
      priceAtDecision: 40,
      killCriteria: null,
    },
    positionEvents: [
      {
        kind: GapFinderPositionEventKindEnum.ENTRY,
        price: overrides.entryPrice ?? 40,
        quantity: overrides.quantity ?? 100,
      },
    ],
  };
}
