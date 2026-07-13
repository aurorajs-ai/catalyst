import { GapFinderWatchlistItemStatusEnum } from '@api/graphql';
import { GapFinderCreateDecisionHandler } from '@app/gap-finder/decision';
import {
  GapFinderGetWatchlistItemsHandler,
  GapFinderUpdateWatchlistItemByIdHandler,
} from '@app/gap-finder/watchlist-item';
import { Test } from '@nestjs/testing';
import { RecordDiscardHandler } from './record-discard.handler';

describe('RecordDiscardHandler', () => {
  let handler: RecordDiscardHandler;

  const createDecisionHandler = { main: jest.fn() };
  const getWatchlistItemsHandler = { main: jest.fn() };
  const updateWatchlistItemByIdHandler = { main: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [
        RecordDiscardHandler,
        { provide: GapFinderCreateDecisionHandler, useValue: createDecisionHandler },
        { provide: GapFinderGetWatchlistItemsHandler, useValue: getWatchlistItemsHandler },
        {
          provide: GapFinderUpdateWatchlistItemByIdHandler,
          useValue: updateWatchlistItemByIdHandler,
        },
      ],
    }).compile();

    handler = moduleRef.get(RecordDiscardHandler);

    createDecisionHandler.main.mockResolvedValue({ id: 'decision-1' });
    getWatchlistItemsHandler.main.mockResolvedValue([]);
    updateWatchlistItemByIdHandler.main.mockResolvedValue({});
  });

  const input = {
    outcome: 'DISCARD' as const,
    studyId: 'study-1',
    companyId: 'company-1',
    comment: 'No moat',
    discardCategory: 'MOAT' as const,
  };

  it('creates exactly ONE decision aggregate', async () => {
    const result = await handler.main(input, 123.45, undefined);

    expect(createDecisionHandler.main).toHaveBeenCalledTimes(1);
    const [payload] = createDecisionHandler.main.mock.calls[0];
    expect(payload).toMatchObject({
      studyId: 'study-1',
      companyId: 'company-1',
      comment: 'No moat',
      discardCategory: 'MOAT',
      priceAtDecision: 123.45,
    });
    expect(result).toEqual({ decisionId: 'decision-1', outcome: 'DISCARD' });
  });

  it('threads the given handlerMeta (tx) to the create call', async () => {
    const txMeta = { repositoryOptions: { transaction: 'FAKE_TX' } };

    await handler.main(input, 100, txMeta);

    expect(createDecisionHandler.main).toHaveBeenCalledWith(expect.anything(), txMeta);
  });

  it('archives any WAITING|ALERTED watchlist item of the same company, in the same tx', async () => {
    getWatchlistItemsHandler.main.mockResolvedValue([
      { id: 'wl-1', status: GapFinderWatchlistItemStatusEnum.ALERTED },
    ]);
    const txMeta = { repositoryOptions: { transaction: 'FAKE_TX' } };

    await handler.main(input, 100, txMeta);

    expect(getWatchlistItemsHandler.main).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ companyId: { eq: 'company-1' } }),
      }),
      undefined,
      txMeta,
    );
    expect(updateWatchlistItemByIdHandler.main).toHaveBeenCalledWith(
      { id: 'wl-1', status: GapFinderWatchlistItemStatusEnum.ARCHIVED },
      undefined,
      txMeta,
    );
  });

  it('does nothing to the watchlist when the company has no active watch', async () => {
    getWatchlistItemsHandler.main.mockResolvedValue([]);

    await handler.main(input, 100, undefined);

    expect(updateWatchlistItemByIdHandler.main).not.toHaveBeenCalled();
  });
});
