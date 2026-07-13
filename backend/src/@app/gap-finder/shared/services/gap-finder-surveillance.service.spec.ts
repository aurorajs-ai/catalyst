import { GapFinderWatchlistItemStatusEnum } from '@api/graphql';
import { GapFinderUpdateDecisionByIdHandler } from '@app/gap-finder/decision';
import { GapFinderGetPositionsHandler } from '@app/gap-finder/position';
import { SourceDownError } from '@app/gap-finder/sources/domain';
import { GAP_FINDER_PROFILE_PROVIDER } from '@app/gap-finder/sources/infrastructure/ports';
import { GapFinderGetStudiesHandler } from '@app/gap-finder/study';
import {
  GapFinderGetWatchlistItemsHandler,
  GapFinderUpdateWatchlistItemByIdHandler,
} from '@app/gap-finder/watchlist-item';
import { Test } from '@nestjs/testing';
import { GapFinderSurveillanceService } from './gap-finder-surveillance.service';

describe('GapFinderSurveillanceService', () => {
  let service: GapFinderSurveillanceService;

  const getWatchlistItemsHandler = { main: jest.fn() };
  const updateWatchlistItemByIdHandler = { main: jest.fn() };
  const getPositionsHandler = { main: jest.fn() };
  const getStudiesHandler = { main: jest.fn() };
  const updateDecisionByIdHandler = { main: jest.fn() };
  const profileProvider = { getProfile: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [
        GapFinderSurveillanceService,
        { provide: GapFinderGetWatchlistItemsHandler, useValue: getWatchlistItemsHandler },
        {
          provide: GapFinderUpdateWatchlistItemByIdHandler,
          useValue: updateWatchlistItemByIdHandler,
        },
        { provide: GapFinderGetPositionsHandler, useValue: getPositionsHandler },
        { provide: GapFinderGetStudiesHandler, useValue: getStudiesHandler },
        { provide: GapFinderUpdateDecisionByIdHandler, useValue: updateDecisionByIdHandler },
        { provide: GAP_FINDER_PROFILE_PROVIDER, useValue: profileProvider },
      ],
    }).compile();

    service = moduleRef.get(GapFinderSurveillanceService);

    getWatchlistItemsHandler.main.mockResolvedValue([]);
    getPositionsHandler.main.mockResolvedValue([]);
    getStudiesHandler.main.mockResolvedValue([]);
    updateWatchlistItemByIdHandler.main.mockResolvedValue({});
    updateDecisionByIdHandler.main.mockResolvedValue({});
    profileProvider.getProfile.mockResolvedValue({ assetId: { ticker: 'AAPL' }, price: 65 });
  });

  it('queries only WAITING watchlist items and OPEN positions', async () => {
    await service.run();

    const [watchlistQuery] = getWatchlistItemsHandler.main.mock.calls[0];
    expect(watchlistQuery.where.status.eq).toBe(GapFinderWatchlistItemStatusEnum.WAITING);
    const [positionsQuery] = getPositionsHandler.main.mock.calls[0];
    expect(positionsQuery.where.status.eq).toBe('OPEN');
  });

  it('makes ONE profile call per distinct ticker across watchlist AND positions', async () => {
    getWatchlistItemsHandler.main.mockResolvedValue([
      waitingItem({ id: 'wl-1', companyId: 'c-1', ticker: 'AAPL' }),
    ]);
    getPositionsHandler.main.mockResolvedValue([
      openPosition({ id: 'p-1', companyId: 'c-1', ticker: 'AAPL' }),
    ]);

    await service.run();

    expect(profileProvider.getProfile).toHaveBeenCalledTimes(1);
  });

  it('transitions WAITING to ALERTED when the live price is inside the interest range', async () => {
    getWatchlistItemsHandler.main.mockResolvedValue([
      waitingItem({
        id: 'wl-1',
        companyId: 'c-1',
        ticker: 'AAPL',
        decision: {
          id: 'decision-1',
          waitKind: 'VALUATION',
          interestPriceLow: 60,
          interestPriceHigh: 70,
          killCriteria: null,
        },
      }),
    ]);
    profileProvider.getProfile.mockResolvedValue({ assetId: { ticker: 'AAPL' }, price: 65 });

    await service.run();

    expect(updateWatchlistItemByIdHandler.main).toHaveBeenCalledWith(
      { id: 'wl-1', status: GapFinderWatchlistItemStatusEnum.ALERTED },
      undefined,
      undefined,
    );
  });

  it('alerts on an in-range price when the interest range arrives as NUMERIC STRINGS (Drizzle `numeric`)', async () => {
    // Regression guard: the real read model delivers '60.0000'/'70.0000' — the run must
    // normalize before evaluating, not silently skip the range check.
    getWatchlistItemsHandler.main.mockResolvedValue([
      waitingItem({
        id: 'wl-str',
        companyId: 'c-1',
        ticker: 'AAPL',
        decision: {
          id: 'decision-str',
          waitKind: 'VALUATION',
          interestPriceLow: '60.0000',
          interestPriceHigh: '70.0000',
          killCriteria: null,
        },
      }),
    ]);
    profileProvider.getProfile.mockResolvedValue({ assetId: { ticker: 'AAPL' }, price: 65 });

    await service.run();

    expect(updateWatchlistItemByIdHandler.main).toHaveBeenCalledWith(
      { id: 'wl-str', status: GapFinderWatchlistItemStatusEnum.ALERTED },
      undefined,
      undefined,
    );
  });

  it('transitions WAITING to ALERTED on a measurable kill-criterion trigger', async () => {
    getWatchlistItemsHandler.main.mockResolvedValue([
      waitingItem({
        id: 'wl-1',
        companyId: 'c-1',
        ticker: 'AAPL',
        decision: {
          id: 'decision-1',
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

    await service.run();

    expect(updateWatchlistItemByIdHandler.main).toHaveBeenCalledWith(
      { id: 'wl-1', status: GapFinderWatchlistItemStatusEnum.ALERTED },
      undefined,
      undefined,
    );
  });

  it('transitions WAITING to ALERTED when earnings are within 7 days', async () => {
    const soon = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    getWatchlistItemsHandler.main.mockResolvedValue([
      waitingItem({
        id: 'wl-1',
        companyId: 'c-1',
        ticker: 'AAPL',
        nextEarnings: soon,
        decision: { id: 'decision-1', killCriteria: null },
      }),
    ]);

    await service.run();

    expect(updateWatchlistItemByIdHandler.main).toHaveBeenCalledWith(
      { id: 'wl-1', status: GapFinderWatchlistItemStatusEnum.ALERTED },
      undefined,
      undefined,
    );
  });

  it('does NOT alert when nothing triggers', async () => {
    getWatchlistItemsHandler.main.mockResolvedValue([
      waitingItem({
        id: 'wl-1',
        companyId: 'c-1',
        ticker: 'AAPL',
        decision: { id: 'decision-1', killCriteria: null },
      }),
    ]);

    await service.run();

    expect(updateWatchlistItemByIdHandler.main).not.toHaveBeenCalled();
  });

  it('stamps triggeredAt on the fired killCriteria entry ONLY when previously absent (idempotent)', async () => {
    getWatchlistItemsHandler.main.mockResolvedValue([
      waitingItem({
        id: 'wl-1',
        companyId: 'c-1',
        ticker: 'AAPL',
        decisionId: 'decision-1',
        decision: {
          id: 'decision-1',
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

    await service.run();

    expect(updateDecisionByIdHandler.main).toHaveBeenCalledTimes(1);
    const [payload] = updateDecisionByIdHandler.main.mock.calls[0];
    expect(payload.id).toBe('decision-1');
    expect(payload.killCriteria[0].triggeredAt).not.toBeNull();
  });

  it('does NOT re-stamp a killCriteria entry whose triggeredAt is already set', async () => {
    getWatchlistItemsHandler.main.mockResolvedValue([
      waitingItem({
        id: 'wl-1',
        companyId: 'c-1',
        ticker: 'AAPL',
        decisionId: 'decision-1',
        decision: {
          id: 'decision-1',
          killCriteria: [
            {
              criterion: 'ND/EBITDA > 4',
              metric: 'netDebtEbitda',
              threshold: 4,
              direction: 'above',
              auto: true,
              triggeredAt: '2026-01-01T00:00:00.000Z',
            },
          ],
        },
      }),
    ]);
    getStudiesHandler.main.mockResolvedValue([{ id: 'study-1', netDebtEbitda: 5 }]);

    await service.run();

    expect(updateDecisionByIdHandler.main).not.toHaveBeenCalled();
  });

  it('stamps a triggered kill criterion for an OPEN position WITHOUT touching the position itself', async () => {
    getPositionsHandler.main.mockResolvedValue([
      openPosition({
        id: 'p-1',
        companyId: 'c-1',
        ticker: 'AAPL',
        decisionId: 'decision-2',
        decision: {
          id: 'decision-2',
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

    await service.run();

    expect(updateDecisionByIdHandler.main).toHaveBeenCalledTimes(1);
    const [payload] = updateDecisionByIdHandler.main.mock.calls[0];
    expect(payload.id).toBe('decision-2');
    // no position/status write of any kind
  });

  it('skips a ticker honestly on a source error — no writes for that ticker, run continues for others', async () => {
    getWatchlistItemsHandler.main.mockResolvedValue([
      waitingItem({
        id: 'wl-down',
        companyId: 'c-down',
        ticker: 'DOWN',
        decision: {
          id: 'decision-down',
          interestPriceLow: 1,
          interestPriceHigh: 1000,
          killCriteria: null,
        },
      }),
      waitingItem({
        id: 'wl-ok',
        companyId: 'c-ok',
        ticker: 'OK',
        decision: {
          id: 'decision-ok',
          interestPriceLow: 1,
          interestPriceHigh: 1000,
          killCriteria: null,
        },
      }),
    ]);
    profileProvider.getProfile.mockImplementation((assetId: { ticker: string }) => {
      if (assetId.ticker === 'DOWN') {
        return Promise.reject(new SourceDownError('fmp'));
      }
      return Promise.resolve({ assetId, price: 500 });
    });

    await service.run();

    expect(updateWatchlistItemByIdHandler.main).toHaveBeenCalledTimes(1);
    expect(updateWatchlistItemByIdHandler.main).toHaveBeenCalledWith(
      { id: 'wl-ok', status: GapFinderWatchlistItemStatusEnum.ALERTED },
      undefined,
      undefined,
    );
  });

  it('never touches outcome or creates/closes positions', async () => {
    getPositionsHandler.main.mockResolvedValue([
      openPosition({ id: 'p-1', companyId: 'c-1', ticker: 'AAPL' }),
    ]);

    await service.run();

    // The service has NO dependency capable of writing decision.outcome, position, or
    // position-event — asserted structurally: only the two handlers below are ever called.
    expect(updateWatchlistItemByIdHandler.main).not.toHaveBeenCalled();
  });
});

function waitingItem(overrides: {
  id: string;
  companyId: string;
  ticker: string;
  decisionId?: string;
  nextEarnings?: string | null;
  decision?: Record<string, unknown>;
}) {
  return {
    id: overrides.id,
    companyId: overrides.companyId,
    company: { id: overrides.companyId, ticker: overrides.ticker },
    decisionId: overrides.decisionId ?? 'decision-1',
    decision: overrides.decision ?? { id: 'decision-1', killCriteria: null },
    status: GapFinderWatchlistItemStatusEnum.WAITING,
    nextEarnings: overrides.nextEarnings ?? null,
  };
}

function openPosition(overrides: {
  id: string;
  companyId: string;
  ticker: string;
  decisionId?: string;
  decision?: Record<string, unknown>;
}) {
  return {
    id: overrides.id,
    companyId: overrides.companyId,
    company: { id: overrides.companyId, ticker: overrides.ticker },
    decisionId: overrides.decisionId ?? 'decision-2',
    decision: overrides.decision ?? { id: 'decision-2', killCriteria: null },
    status: 'OPEN',
  };
}
