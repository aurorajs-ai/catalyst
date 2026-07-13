import { GapFinderWatchlistItemStatusEnum } from '@api/graphql';
import { GapFinderCreateDecisionHandler } from '@app/gap-finder/decision';
import { GapFinderCreateWatchlistItemHandler } from '@app/gap-finder/watchlist-item';
import { Test } from '@nestjs/testing';
import { RecordWaitHandler } from './record-wait.handler';

describe('RecordWaitHandler', () => {
  let handler: RecordWaitHandler;

  const createDecisionHandler = { main: jest.fn() };
  const createWatchlistItemHandler = { main: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [
        RecordWaitHandler,
        { provide: GapFinderCreateDecisionHandler, useValue: createDecisionHandler },
        { provide: GapFinderCreateWatchlistItemHandler, useValue: createWatchlistItemHandler },
      ],
    }).compile();

    handler = moduleRef.get(RecordWaitHandler);

    createDecisionHandler.main.mockResolvedValue({ id: 'decision-1' });
    createWatchlistItemHandler.main.mockResolvedValue({ id: 'wl-1' });
  });

  const valuationInput = {
    outcome: 'WAIT' as const,
    studyId: 'study-1',
    companyId: 'company-1',
    comment: 'Great biz, pricey',
    waitKind: 'VALUATION' as const,
    interestPriceLow: 60,
    interestPriceHigh: 70,
  };

  it('creates a decision AND a watchlist-item WAITING within the given tx (handlerMeta)', async () => {
    const txMeta = { repositoryOptions: { transaction: 'FAKE_TX' } };

    const result = await handler.main(valuationInput, 85, txMeta);

    expect(createDecisionHandler.main).toHaveBeenCalledTimes(1);
    expect(createWatchlistItemHandler.main).toHaveBeenCalledTimes(1);
    expect(createDecisionHandler.main).toHaveBeenCalledWith(expect.anything(), txMeta);
    expect(createWatchlistItemHandler.main).toHaveBeenCalledWith(expect.anything(), txMeta);

    const [decisionPayload] = createDecisionHandler.main.mock.calls[0];
    expect(decisionPayload).toMatchObject({
      waitKind: 'VALUATION',
      interestPriceLow: 60,
      interestPriceHigh: 70,
      priceAtDecision: 85,
    });

    const [watchlistPayload] = createWatchlistItemHandler.main.mock.calls[0];
    expect(watchlistPayload).toMatchObject({
      companyId: 'company-1',
      decisionId: 'decision-1',
      status: GapFinderWatchlistItemStatusEnum.WAITING,
    });

    expect(result).toEqual({ decisionId: 'decision-1', outcome: 'WAIT', watchlistItemId: 'wl-1' });
  });

  it('links the watchlist-item to the decision that was just created', async () => {
    createDecisionHandler.main.mockResolvedValue({ id: 'decision-XYZ' });

    await handler.main(valuationInput, 85, undefined);

    const [watchlistPayload] = createWatchlistItemHandler.main.mock.calls[0];
    expect(watchlistPayload.decisionId).toBe('decision-XYZ');
  });

  it('a TIMING wait persists with no interest range', async () => {
    await handler.main(
      {
        outcome: 'WAIT',
        studyId: 'study-1',
        companyId: 'company-1',
        comment: 'Waiting for the analyst day',
        waitKind: 'TIMING',
      },
      85,
      undefined,
    );

    const [decisionPayload] = createDecisionHandler.main.mock.calls[0];
    expect(decisionPayload.interestPriceLow).toBeNull();
    expect(decisionPayload.interestPriceHigh).toBeNull();
  });

  it('passes through nextEarnings and notes to the watchlist-item', async () => {
    await handler.main(
      { ...valuationInput, nextEarnings: '2026-08-01', notes: 'wait for Q2 print' },
      85,
      undefined,
    );

    const [watchlistPayload] = createWatchlistItemHandler.main.mock.calls[0];
    expect(watchlistPayload.nextEarnings).toBe('2026-08-01');
    expect(watchlistPayload.notes).toBe('wait for Q2 print');
  });
});
