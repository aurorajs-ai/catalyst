import {
  GapFinderPositionEventKindEnum,
  GapFinderPositionStatusEnum,
  GapFinderWatchlistItemStatusEnum,
} from '@api/graphql';
import { GapFinderCreateDecisionHandler } from '@app/gap-finder/decision';
import { GapFinderCreatePositionHandler } from '@app/gap-finder/position';
import { GapFinderCreatePositionEventHandler } from '@app/gap-finder/position-event';
import {
  GapFinderGetWatchlistItemsHandler,
  GapFinderUpdateWatchlistItemByIdHandler,
} from '@app/gap-finder/watchlist-item';
import { Test } from '@nestjs/testing';
import { RecordEnterHandler } from './record-enter.handler';

describe('RecordEnterHandler', () => {
  let handler: RecordEnterHandler;

  const createDecisionHandler = { main: jest.fn() };
  const createPositionHandler = { main: jest.fn() };
  const createPositionEventHandler = { main: jest.fn() };
  const getWatchlistItemsHandler = { main: jest.fn() };
  const updateWatchlistItemByIdHandler = { main: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [
        RecordEnterHandler,
        { provide: GapFinderCreateDecisionHandler, useValue: createDecisionHandler },
        { provide: GapFinderCreatePositionHandler, useValue: createPositionHandler },
        { provide: GapFinderCreatePositionEventHandler, useValue: createPositionEventHandler },
        { provide: GapFinderGetWatchlistItemsHandler, useValue: getWatchlistItemsHandler },
        {
          provide: GapFinderUpdateWatchlistItemByIdHandler,
          useValue: updateWatchlistItemByIdHandler,
        },
      ],
    }).compile();

    handler = moduleRef.get(RecordEnterHandler);

    createDecisionHandler.main.mockResolvedValue({ id: 'decision-1' });
    createPositionHandler.main.mockResolvedValue({ id: 'position-1' });
    createPositionEventHandler.main.mockResolvedValue({ id: 'event-1' });
    getWatchlistItemsHandler.main.mockResolvedValue([]);
    updateWatchlistItemByIdHandler.main.mockResolvedValue({});
  });

  const input = {
    outcome: 'ENTER' as const,
    studyId: 'study-1',
    companyId: 'company-1',
    comment: 'Buying the dip',
    entryPrice: 40,
    quantity: 100,
  };

  it('creates decision + position OPEN + position-event ENTRY, all within the given tx', async () => {
    const txMeta = { repositoryOptions: { transaction: 'FAKE_TX' } };

    const result = await handler.main(input, 42, txMeta);

    expect(createDecisionHandler.main).toHaveBeenCalledWith(expect.anything(), txMeta);
    expect(createPositionHandler.main).toHaveBeenCalledWith(expect.anything(), txMeta);
    expect(createPositionEventHandler.main).toHaveBeenCalledWith(expect.anything(), txMeta);

    const [positionPayload] = createPositionHandler.main.mock.calls[0];
    expect(positionPayload).toMatchObject({
      companyId: 'company-1',
      decisionId: 'decision-1',
      status: GapFinderPositionStatusEnum.OPEN,
    });
    expect(typeof positionPayload.openedAt).toBe('string');

    const [eventPayload] = createPositionEventHandler.main.mock.calls[0];
    expect(eventPayload).toMatchObject({
      positionId: 'position-1',
      kind: GapFinderPositionEventKindEnum.ENTRY,
      price: 40,
      quantity: 100,
    });

    expect(result).toEqual({
      decisionId: 'decision-1',
      outcome: 'ENTER',
      positionId: 'position-1',
      positionEventId: 'event-1',
    });
  });

  it('defaults benchmarkMarket to SPY when omitted', async () => {
    await handler.main(input, 42, undefined);

    const [decisionPayload] = createDecisionHandler.main.mock.calls[0];
    expect(decisionPayload.benchmarkMarket).toBe('SPY');
  });

  it('respects an explicit benchmarkMarket and benchmarkSector', async () => {
    await handler.main({ ...input, benchmarkMarket: 'QQQ', benchmarkSector: 'XLK' }, 42, undefined);

    const [decisionPayload] = createDecisionHandler.main.mock.calls[0];
    expect(decisionPayload.benchmarkMarket).toBe('QQQ');
    expect(decisionPayload.benchmarkSector).toBe('XLK');
  });

  it('converts any WAITING|ALERTED watchlist item of the same company to CONVERTED, in the same tx', async () => {
    getWatchlistItemsHandler.main.mockResolvedValue([
      { id: 'wl-1', status: GapFinderWatchlistItemStatusEnum.WAITING },
    ]);
    const txMeta = { repositoryOptions: { transaction: 'FAKE_TX' } };

    await handler.main(input, 42, txMeta);

    expect(updateWatchlistItemByIdHandler.main).toHaveBeenCalledWith(
      { id: 'wl-1', status: GapFinderWatchlistItemStatusEnum.CONVERTED },
      undefined,
      txMeta,
    );
  });

  it('does nothing to the watchlist when there is no active watch for the company', async () => {
    getWatchlistItemsHandler.main.mockResolvedValue([]);

    await handler.main(input, 42, undefined);

    expect(updateWatchlistItemByIdHandler.main).not.toHaveBeenCalled();
  });

  it('uses the explicit eventDate when provided instead of defaulting to today', async () => {
    await handler.main({ ...input, eventDate: '2026-01-15' }, 42, undefined);

    const [eventPayload] = createPositionEventHandler.main.mock.calls[0];
    expect(eventPayload.eventDate).toBe('2026-01-15');
    const [positionPayload] = createPositionHandler.main.mock.calls[0];
    expect(positionPayload.openedAt).toBe('2026-01-15');
  });
});
