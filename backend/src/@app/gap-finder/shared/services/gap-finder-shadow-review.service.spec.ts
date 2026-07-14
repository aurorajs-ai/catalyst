import { GapFinderGetDecisionsHandler } from '@app/gap-finder/decision';
import { GapFinderCreateDecisionReviewHandler } from '@app/gap-finder/decision-review';
import { SourceDownError } from '@app/gap-finder/sources/domain';
import { GAP_FINDER_PROFILE_PROVIDER } from '@app/gap-finder/sources/infrastructure/ports';
import { Test } from '@nestjs/testing';
import { GapFinderShadowReviewService } from './gap-finder-shadow-review.service';

describe('GapFinderShadowReviewService', () => {
  let service: GapFinderShadowReviewService;

  const getDecisionsHandler = { main: jest.fn() };
  const createDecisionReviewHandler = { main: jest.fn() };
  const profileProvider = { getProfile: jest.fn() };

  const TODAY = new Date('2026-07-14T00:00:00.000Z');

  beforeEach(async () => {
    jest.clearAllMocks();
    jest.useFakeTimers().setSystemTime(TODAY);

    const moduleRef = await Test.createTestingModule({
      providers: [
        GapFinderShadowReviewService,
        { provide: GapFinderGetDecisionsHandler, useValue: getDecisionsHandler },
        { provide: GapFinderCreateDecisionReviewHandler, useValue: createDecisionReviewHandler },
        { provide: GAP_FINDER_PROFILE_PROVIDER, useValue: profileProvider },
      ],
    }).compile();

    service = moduleRef.get(GapFinderShadowReviewService);

    getDecisionsHandler.main.mockResolvedValue([]);
    createDecisionReviewHandler.main.mockResolvedValue({});
    profileProvider.getProfile.mockResolvedValue({ assetId: { ticker: 'AAPL' }, price: 65 });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  function decision(overrides: {
    id: string;
    ticker: string;
    createdAt: string;
    priceAtDecision?: number;
    decisionReviews?: Array<{ horizonMonths: number }>;
  }) {
    return {
      id: overrides.id,
      companyId: `company-${overrides.ticker}`,
      company: { id: `company-${overrides.ticker}`, ticker: overrides.ticker },
      createdAt: overrides.createdAt,
      priceAtDecision: overrides.priceAtDecision ?? 40,
      decisionReviews: overrides.decisionReviews ?? [],
    };
  }

  it('writes a review for a horizon that just matured (createdAt + 6m == today)', async () => {
    getDecisionsHandler.main.mockResolvedValue([
      decision({ id: 'd-1', ticker: 'AAPL', createdAt: '2026-01-14', priceAtDecision: 40 }),
    ]);
    profileProvider.getProfile.mockResolvedValue({ assetId: { ticker: 'AAPL' }, price: 50 });

    const result = await service.run();

    expect(createDecisionReviewHandler.main).toHaveBeenCalledWith(
      expect.objectContaining({
        decisionId: 'd-1',
        horizonMonths: 6,
        assetReturnPct: 25,
        sectorReturnPct: null,
        marketReturnPct: null,
        alphaVsSectorPct: null,
        alphaVsMarketPct: null,
        rangeReached: null,
      }),
      undefined,
    );
    expect(result.computed).toBe(1);
  });

  it('skips a horizon that has not matured yet (no write, no fabrication)', async () => {
    getDecisionsHandler.main.mockResolvedValue([
      // createdAt is TODAY -> 6m/12m/24m horizons are all in the future.
      decision({ id: 'd-1', ticker: 'AAPL', createdAt: '2026-07-14' }),
    ]);

    const result = await service.run();

    expect(createDecisionReviewHandler.main).not.toHaveBeenCalled();
    expect(result.computed).toBe(0);
    expect(result.skippedNotMatured).toBe(3); // 6/12/24 all not yet reached
  });

  it('skips a MISSED horizon (matured long before this cron existed) — permanent sin-dato', async () => {
    getDecisionsHandler.main.mockResolvedValue([
      decision({ id: 'd-1', ticker: 'AAPL', createdAt: '2020-01-01' }),
    ]);

    const result = await service.run();

    // 6m/12m/24m all matured and are long past the 14-day tolerance window.
    expect(createDecisionReviewHandler.main).not.toHaveBeenCalled();
    expect(result.computed).toBe(0);
  });

  it('is idempotent: does not recompute a horizon that already has a decision-review row', async () => {
    getDecisionsHandler.main.mockResolvedValue([
      decision({
        id: 'd-1',
        ticker: 'AAPL',
        createdAt: '2026-01-14',
        decisionReviews: [{ horizonMonths: 6 }],
      }),
    ]);

    const result = await service.run();

    expect(createDecisionReviewHandler.main).not.toHaveBeenCalled();
    expect(result.skippedAlreadyPresent).toBe(1);
  });

  it('covers ALL outcomes universally: DISCARD/WAIT/ENTER decisions all get reviews (design D2)', async () => {
    getDecisionsHandler.main.mockResolvedValue([
      decision({ id: 'discard-1', ticker: 'AAA', createdAt: '2026-01-14' }),
      decision({ id: 'wait-1', ticker: 'BBB', createdAt: '2026-01-14' }),
      decision({ id: 'enter-1', ticker: 'CCC', createdAt: '2026-01-14' }),
    ]);
    profileProvider.getProfile.mockResolvedValue({ price: 50 });

    const result = await service.run();

    expect(createDecisionReviewHandler.main).toHaveBeenCalledTimes(3);
    expect(result.computed).toBe(3);
  });

  it('makes ONE getProfile call per distinct ticker, even across multiple decisions', async () => {
    getDecisionsHandler.main.mockResolvedValue([
      decision({ id: 'd-1', ticker: 'AAPL', createdAt: '2026-01-14' }),
      decision({ id: 'd-2', ticker: 'AAPL', createdAt: '2026-01-14' }),
    ]);

    await service.run();

    expect(profileProvider.getProfile).toHaveBeenCalledTimes(1);
  });

  it('benchmarks/alpha/rangeReached are ALWAYS null — no TR-index source exists (design D3)', async () => {
    getDecisionsHandler.main.mockResolvedValue([
      decision({ id: 'd-1', ticker: 'AAPL', createdAt: '2026-01-14' }),
    ]);

    await service.run();

    const [payload] = createDecisionReviewHandler.main.mock.calls[0];
    expect(payload.sectorReturnPct).toBeNull();
    expect(payload.marketReturnPct).toBeNull();
    expect(payload.alphaVsSectorPct).toBeNull();
    expect(payload.alphaVsMarketPct).toBeNull();
    expect(payload.rangeReached).toBeNull();
  });

  it('skips a ticker honestly on a source error — no writes for that ticker, run continues for others', async () => {
    getDecisionsHandler.main.mockResolvedValue([
      decision({ id: 'd-down', ticker: 'DOWN', createdAt: '2026-01-14' }),
      decision({ id: 'd-ok', ticker: 'OK', createdAt: '2026-01-14' }),
    ]);
    profileProvider.getProfile.mockImplementation((assetId: { ticker: string }) => {
      if (assetId.ticker === 'DOWN') return Promise.reject(new SourceDownError('fmp'));
      return Promise.resolve({ assetId, price: 60 });
    });

    const result = await service.run();

    expect(createDecisionReviewHandler.main).toHaveBeenCalledTimes(1);
    expect(createDecisionReviewHandler.main).toHaveBeenCalledWith(
      expect.objectContaining({ decisionId: 'd-ok' }),
      undefined,
    );
    expect(result.skippedTickers).toBe(1);
    expect(result.computed).toBe(1);
  });

  it('loads decisions with company + decisionReviews relations (structural guard — no dependency on watchlist-item/position)', async () => {
    // Structural guard: the service has no dependency capable of touching those aggregates —
    // asserted by construction (constructor only wires the two handlers above + profile port).
    getDecisionsHandler.main.mockResolvedValue([
      decision({ id: 'd-1', ticker: 'AAPL', createdAt: '2026-01-14' }),
    ]);

    await service.run();

    const [query] = getDecisionsHandler.main.mock.calls[0];
    expect(query.relations).toEqual({ company: true, decisionReviews: true });
  });
});
