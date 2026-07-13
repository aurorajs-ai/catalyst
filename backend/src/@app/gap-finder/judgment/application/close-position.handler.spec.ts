import { GapFinderPositionEventKindEnum, GapFinderPositionStatusEnum } from '@api/graphql';
import {
  GapFinderFindPositionByIdHandler,
  GapFinderUpdatePositionByIdHandler,
} from '@app/gap-finder/position';
import { GapFinderCreatePositionEventHandler } from '@app/gap-finder/position-event';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { BadRequestException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ClosePositionHandler } from './close-position.handler';

describe('ClosePositionHandler', () => {
  let handler: ClosePositionHandler;

  const findPositionByIdHandler = { main: jest.fn() };
  const createPositionEventHandler = { main: jest.fn() };
  const updatePositionByIdHandler = { main: jest.fn() };
  const db = { transaction: jest.fn() };

  const openPosition = {
    id: 'position-1',
    status: GapFinderPositionStatusEnum.OPEN,
    positionEvents: [
      {
        id: 'event-entry',
        kind: GapFinderPositionEventKindEnum.ENTRY,
        price: 40,
        quantity: 100,
        eventDate: '2026-01-01',
      },
    ],
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [
        ClosePositionHandler,
        { provide: GapFinderFindPositionByIdHandler, useValue: findPositionByIdHandler },
        { provide: GapFinderCreatePositionEventHandler, useValue: createPositionEventHandler },
        { provide: GapFinderUpdatePositionByIdHandler, useValue: updatePositionByIdHandler },
        { provide: DRIZZLE_CONNECTION, useValue: db },
      ],
    }).compile();

    handler = moduleRef.get(ClosePositionHandler);

    findPositionByIdHandler.main.mockResolvedValue(openPosition);
    createPositionEventHandler.main.mockResolvedValue({ id: 'event-exit' });
    updatePositionByIdHandler.main.mockResolvedValue({});
    db.transaction.mockImplementation(async (callback: (tx: unknown) => Promise<unknown>) =>
      callback({}),
    );
  });

  const input = {
    positionId: 'position-1',
    eventDate: '2026-02-01',
    exitPrice: 50,
    exitReason: 'THESIS_FULFILLED' as const,
  };

  it('appends an EXIT event and updates the position to CLOSED with computed realized P/L', async () => {
    const result = await handler.main(input);

    expect(createPositionEventHandler.main).toHaveBeenCalledTimes(1);
    const [eventPayload] = createPositionEventHandler.main.mock.calls[0];
    expect(eventPayload).toMatchObject({
      positionId: 'position-1',
      kind: GapFinderPositionEventKindEnum.EXIT,
      eventDate: '2026-02-01',
      price: 50,
      quantity: 100,
    });

    expect(updatePositionByIdHandler.main).toHaveBeenCalledTimes(1);
    const [positionPayload] = updatePositionByIdHandler.main.mock.calls[0];
    expect(positionPayload).toMatchObject({
      id: 'position-1',
      status: GapFinderPositionStatusEnum.CLOSED,
      closedAt: '2026-02-01',
      exitReason: 'THESIS_FULFILLED',
      realizedPnl: 1000,
      realizedPnlPct: 25,
    });
    // benchmark/alpha fields must NOT be set by this handler (design D6, cambio 7 pending)
    expect(positionPayload.benchmarkSectorReturnPct).toBeUndefined();
    expect(positionPayload.benchmarkMarketReturnPct).toBeUndefined();
    expect(positionPayload.alphaVsSectorPct).toBeUndefined();
    expect(positionPayload.alphaVsMarketPct).toBeUndefined();

    expect(result).toEqual({
      positionId: 'position-1',
      status: 'CLOSED',
      realizedPnl: 1000,
      realizedPnlPct: 25,
    });
  });

  it('normalizes string numerics from the repository (Drizzle returns `numeric` as string) before computing and re-persisting', async () => {
    // Regression guard, found RED by judgment.e2e-spec: the real find handler returns
    // price/quantity as STRINGS ('40.0000'), and forwarding the raw quantity into the EXIT
    // create payload fails the generated handler's @Sanitize decimal validation.
    findPositionByIdHandler.main.mockResolvedValue({
      ...openPosition,
      positionEvents: [
        {
          id: 'event-entry',
          kind: GapFinderPositionEventKindEnum.ENTRY,
          price: '40.0000',
          quantity: '100.0000',
          eventDate: '2026-01-01',
        },
      ],
    });

    const result = await handler.main(input);

    const [eventPayload] = createPositionEventHandler.main.mock.calls[0];
    expect(eventPayload.quantity).toBe(100); // number, never the raw string
    expect(result.realizedPnl).toBe(1000);
    expect(result.realizedPnlPct).toBe(25);
  });

  it('runs the append + update inside ONE transaction', async () => {
    await handler.main(input);

    expect(db.transaction).toHaveBeenCalledTimes(1);
  });

  it('sets exitKillCriterion ONLY when exitReason is KILL_CRITERION', async () => {
    await handler.main({
      ...input,
      exitReason: 'KILL_CRITERION',
      exitKillCriterion: 'ND/EBITDA > 4x',
    });

    const [positionPayload] = updatePositionByIdHandler.main.mock.calls[0];
    expect(positionPayload.exitKillCriterion).toBe('ND/EBITDA > 4x');
  });

  it('leaves exitKillCriterion null for non-KILL_CRITERION exit reasons', async () => {
    await handler.main({ ...input, exitReason: 'STOP' });

    const [positionPayload] = updatePositionByIdHandler.main.mock.calls[0];
    expect(positionPayload.exitKillCriterion).toBeNull();
  });

  it.each([
    'THESIS_FULFILLED',
    'KILL_CRITERION',
    'STOP',
    'BETTER_OPPORTUNITY',
    'MISTAKE_ADMITTED',
    'LIQUIDITY_NEED',
  ] as const)('accepts exitReason %s (all six schema values)', async (exitReason) => {
    await expect(
      handler.main({
        ...input,
        exitReason,
        exitKillCriterion: exitReason === 'KILL_CRITERION' ? 'x' : undefined,
      }),
    ).resolves.toBeDefined();
  });

  it('rejects closing an already-CLOSED position — no event appended', async () => {
    findPositionByIdHandler.main.mockResolvedValue({
      ...openPosition,
      status: GapFinderPositionStatusEnum.CLOSED,
    });

    await expect(handler.main(input)).rejects.toThrow(BadRequestException);
    expect(createPositionEventHandler.main).not.toHaveBeenCalled();
    expect(updatePositionByIdHandler.main).not.toHaveBeenCalled();
  });

  it('rejects a position missing its ENTRY event — no event appended', async () => {
    findPositionByIdHandler.main.mockResolvedValue({ ...openPosition, positionEvents: [] });

    await expect(handler.main(input)).rejects.toThrow(BadRequestException);
    expect(createPositionEventHandler.main).not.toHaveBeenCalled();
  });

  it('rejects KILL_CRITERION exit without exitKillCriterion', async () => {
    await expect(handler.main({ ...input, exitReason: 'KILL_CRITERION' })).rejects.toThrow(
      BadRequestException,
    );
    expect(createPositionEventHandler.main).not.toHaveBeenCalled();
  });
});
