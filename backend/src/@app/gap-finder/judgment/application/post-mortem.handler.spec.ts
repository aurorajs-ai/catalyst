import { GapFinderGetDecisionsHandler } from '@app/gap-finder/decision';
import { GapFinderGetPositionsHandler } from '@app/gap-finder/position';
import { GapFinderGetWatchlistItemsHandler } from '@app/gap-finder/watchlist-item';
import { Test } from '@nestjs/testing';
import { PostMortemHandler } from './post-mortem.handler';

describe('PostMortemHandler', () => {
  let handler: PostMortemHandler;

  const getDecisionsHandler = { main: jest.fn() };
  const getWatchlistItemsHandler = { main: jest.fn() };
  const getPositionsHandler = { main: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [
        PostMortemHandler,
        { provide: GapFinderGetDecisionsHandler, useValue: getDecisionsHandler },
        { provide: GapFinderGetWatchlistItemsHandler, useValue: getWatchlistItemsHandler },
        { provide: GapFinderGetPositionsHandler, useValue: getPositionsHandler },
      ],
    }).compile();

    handler = moduleRef.get(PostMortemHandler);

    getDecisionsHandler.main.mockResolvedValue([]);
    getWatchlistItemsHandler.main.mockResolvedValue([]);
    getPositionsHandler.main.mockResolvedValue([]);
  });

  it('wires DISCARD decisions with a matured 12m review into omissionCostByCategory', async () => {
    getDecisionsHandler.main.mockResolvedValue([
      {
        outcome: 'DISCARD',
        discardCategory: 'DEBT',
        decisionReviews: [{ horizonMonths: 12, assetReturnPct: '10.0000' }],
      },
      { outcome: 'ENTER', decisionReviews: [] },
    ]);

    const result = await handler.main();

    const debt = result.omissionCostByCategory.find((b) => b.discardCategory === 'DEBT');
    expect(debt.n).toBe(1);
    expect(debt.meanReturnPct).toBe(10);
  });

  it('wires ENTER decisions joined to study.verdict with a matured 12m review into hitRateByVerdict', async () => {
    getDecisionsHandler.main.mockResolvedValue([
      {
        outcome: 'ENTER',
        study: { verdict: 'UNDERVALUED' },
        decisionReviews: [{ horizonMonths: 12, assetReturnPct: '5.0000' }],
      },
      { outcome: 'DISCARD', discardCategory: 'OTHER', decisionReviews: [] },
    ]);

    const result = await handler.main();

    const undervalued = result.hitRateByVerdict.find((b) => b.verdict === 'UNDERVALUED');
    expect(undervalued.n).toBe(1);
    expect(undervalued.rate).toBe(100);
  });

  it('excludes DISCARD decisions from hitRateByVerdict and ENTER decisions from omissionCostByCategory', async () => {
    getDecisionsHandler.main.mockResolvedValue([
      {
        outcome: 'DISCARD',
        discardCategory: 'DEBT',
        decisionReviews: [{ horizonMonths: 12, assetReturnPct: '10.0000' }],
      },
      {
        outcome: 'ENTER',
        study: { verdict: 'UNDERVALUED' },
        decisionReviews: [{ horizonMonths: 12, assetReturnPct: '5.0000' }],
      },
    ]);

    const result = await handler.main();

    // Every verdict cube's n counts ONLY the ENTER decision, never the DISCARD.
    expect(result.hitRateByVerdict.reduce((sum, b) => sum + b.n, 0)).toBe(1);
    // Every discard category's n counts ONLY the DISCARD decision, never the ENTER.
    expect(result.omissionCostByCategory.reduce((sum, b) => sum + b.n, 0)).toBe(1);
  });

  it('wires watchlist-item statuses into waitEfficacy', async () => {
    getWatchlistItemsHandler.main.mockResolvedValue([
      { status: 'CONVERTED' },
      { status: 'ALERTED' },
      { status: 'WAITING' },
    ]);

    const result = await handler.main();

    expect(result.waitEfficacy).toEqual({
      reachedExecuted: 1,
      reachedNotExecuted: 1,
      notReached: 1,
    });
  });

  it('wires CLOSED positions into positionsPnl (queries only status: CLOSED)', async () => {
    getPositionsHandler.main.mockResolvedValue([
      { exitReason: 'THESIS_FULFILLED', realizedPnl: '1000.00', realizedPnlPct: '25.0000' },
    ]);

    const result = await handler.main();

    expect(result.positionsPnl.overall.n).toBe(1);
    expect(result.positionsPnl.overall.meanRealizedPnlPct).toBe(25);
    const [query] = getPositionsHandler.main.mock.calls[0];
    expect(query.where.status.eq).toBe('CLOSED');
  });

  it('wires a matured post-sale decisionReview (computed AFTER closedAt) into postSaleReturn', async () => {
    getPositionsHandler.main.mockResolvedValue([
      {
        exitReason: 'THESIS_FULFILLED',
        realizedPnl: '1000.00',
        realizedPnlPct: '10.0000',
        closedAt: '2026-01-01',
        decision: {
          decisionReviews: [
            { horizonMonths: 6, assetReturnPct: '30.0000', computedAt: '2026-03-01T00:00:00.000Z' },
          ],
        },
      },
    ]);

    const result = await handler.main();

    expect(result.postSaleReturn.n).toBe(1);
    expect(result.postSaleReturn.meanDeltaPct).toBe(20); // 30 - 10
  });

  it('excludes a decisionReview computed BEFORE closedAt from postSaleReturn (not a post-sale measurement)', async () => {
    getPositionsHandler.main.mockResolvedValue([
      {
        exitReason: 'THESIS_FULFILLED',
        realizedPnl: '1000.00',
        realizedPnlPct: '10.0000',
        closedAt: '2026-06-01',
        decision: {
          decisionReviews: [
            // computed BEFORE the sale — not a post-sale measurement.
            { horizonMonths: 6, assetReturnPct: '5.0000', computedAt: '2026-01-01T00:00:00.000Z' },
          ],
        },
      },
    ]);

    const result = await handler.main();

    expect(result.postSaleReturn.n).toBe(0);
    expect(result.postSaleReturn.meanDeltaPct).toBeNull();
  });

  it('every response bucket propagates sin-dato (null/n:0) instead of a fabricated value when there is no data at all', async () => {
    const result = await handler.main();

    expect(result.omissionCostByCategory.every((b) => b.n === 0 && b.meanReturnPct === null)).toBe(
      true,
    );
    expect(result.hitRateByVerdict.every((b) => b.n === 0 && b.rate === null)).toBe(true);
    expect(result.waitEfficacy).toEqual({
      reachedExecuted: 0,
      reachedNotExecuted: 0,
      notReached: 0,
    });
    expect(result.positionsPnl.overall).toEqual({
      meanRealizedPnlPct: null,
      n: 0,
      alphaVsSectorPct: null,
      alphaVsMarketPct: null,
    });
    expect(result.postSaleReturn).toEqual({ meanDeltaPct: null, n: 0 });
  });
});
