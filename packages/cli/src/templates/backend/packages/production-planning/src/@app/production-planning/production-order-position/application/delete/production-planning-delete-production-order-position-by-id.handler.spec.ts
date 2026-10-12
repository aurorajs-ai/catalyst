import { BadRequestException, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';
import {
  ProductionPlanningDeleteProductionOrderPositionByIdService,
  ProductionPlanningFindProductionOrderPositionByIdService,
  ProductionPlanningGetProductionOrderPositionsService,
} from '@app/production-planning/production-order-position/index.js';
import {
  ProductionPlanningFindProductionOrderHeaderByIdService,
  ProductionPlanningUpdateProductionOrderHeaderByIdService,
} from '@app/production-planning/production-order-header/index.js';
import { ProductionPlanningDeleteProductionOrderPositionByIdHandler } from './production-planning-delete-production-order-position-by-id.handler.js';

describe('ProductionPlanningDeleteProductionOrderPositionByIdHandler', () => {
  let handler: ProductionPlanningDeleteProductionOrderPositionByIdHandler;
  const deleteByIdService = { main: vi.fn() };
  const findPositionByIdService = { main: vi.fn() };
  const getPositionsService = { main: vi.fn() };
  const findHeaderByIdService = { main: vi.fn() };
  const updateHeaderByIdService = { main: vi.fn() };
  const eventEmitter = { emit: vi.fn() }; // MANDATORY — @EmitEvent reads this.eventEmitter

  const POSITION_ID = 'd1e2c3d4-0000-4000-8000-000000000001';
  const HEADER_ID = 'd1e2c3d4-0000-4000-8000-000000000002';

  beforeEach(async () => {
    vi.clearAllMocks();
    vi.useFakeTimers().setSystemTime(new Date('2026-07-13T10:00:00.000Z'));

    const moduleRef = await Test.createTestingModule({
      providers: [
        ProductionPlanningDeleteProductionOrderPositionByIdHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: ProductionPlanningDeleteProductionOrderPositionByIdService, useValue: deleteByIdService },
        {
          provide: ProductionPlanningFindProductionOrderPositionByIdService,
          useValue: findPositionByIdService,
        },
        { provide: ProductionPlanningGetProductionOrderPositionsService, useValue: getPositionsService },
        { provide: ProductionPlanningFindProductionOrderHeaderByIdService, useValue: findHeaderByIdService },
        {
          provide: ProductionPlanningUpdateProductionOrderHeaderByIdService,
          useValue: updateHeaderByIdService,
        },
      ],
    }).compile();

    handler = moduleRef.get(ProductionPlanningDeleteProductionOrderPositionByIdHandler);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  function arrangePosition(headerStatus: string): void {
    findPositionByIdService.main.mockResolvedValue({
      id: POSITION_ID,
      productionOrderHeaderId: HEADER_ID,
    });
    findHeaderByIdService.main.mockResolvedValue({ id: HEADER_ID, status: headerStatus });
  }

  it('throws NotFoundException when the position does not exist', async () => {
    findPositionByIdService.main.mockResolvedValue(null);

    await expect(handler.main('missing-id')).rejects.toThrow(NotFoundException);
    expect(deleteByIdService.main).not.toHaveBeenCalled();
  });

  it('BR-PROD-HEADER-007 guard: rejects deleting a position of a CANCELLED header', async () => {
    arrangePosition('CANCELLED');

    await expect(handler.main(POSITION_ID)).rejects.toThrow(BadRequestException);
    expect(deleteByIdService.main).not.toHaveBeenCalled();
  });

  it('case 1 — no live siblings: header reverts to PENDING clearing startDate and endDate', async () => {
    arrangePosition('IN_PROGRESS');
    getPositionsService.main.mockResolvedValue([]);

    const result = await handler.main(POSITION_ID);

    expect(deleteByIdService.main).toHaveBeenCalledWith(POSITION_ID, undefined, undefined);
    expect(getPositionsService.main).toHaveBeenCalledWith({
      where: { productionOrderHeaderId: { eq: HEADER_ID } },
    });
    expect(updateHeaderByIdService.main).toHaveBeenCalledWith(
      { id: HEADER_ID, status: 'PENDING', startDate: null, endDate: null },
      undefined,
      undefined,
    );
    expect(result).toMatchObject({ id: POSITION_ID });
  });

  it('case 2 — all siblings DONE: header goes DONE stamping endDate=NOW', async () => {
    arrangePosition('IN_PROGRESS');
    getPositionsService.main.mockResolvedValue([{ status: 'DONE' }, { status: 'DONE' }]);

    await handler.main(POSITION_ID);

    expect(updateHeaderByIdService.main).toHaveBeenCalledWith(
      { id: HEADER_ID, status: 'DONE', endDate: '2026-07-13T10:00:00.000Z' },
      undefined,
      undefined,
    );
  });

  it('case 3 — all siblings PENDING: header reverts to PENDING clearing dates', async () => {
    arrangePosition('IN_PROGRESS');
    getPositionsService.main.mockResolvedValue([{ status: 'PENDING' }]);

    await handler.main(POSITION_ID);

    expect(updateHeaderByIdService.main).toHaveBeenCalledWith(
      { id: HEADER_ID, status: 'PENDING', startDate: null, endDate: null },
      undefined,
      undefined,
    );
  });

  it('case 4 — mixed DONE + PENDING (no IN_PROGRESS/ON_HOLD): header goes ON_HOLD clearing endDate', async () => {
    arrangePosition('IN_PROGRESS');
    getPositionsService.main.mockResolvedValue([{ status: 'DONE' }, { status: 'PENDING' }]);

    await handler.main(POSITION_ID);

    expect(updateHeaderByIdService.main).toHaveBeenCalledWith(
      { id: HEADER_ID, status: 'ON_HOLD', endDate: null },
      undefined,
      undefined,
    );
  });

  it('case 5 — at least one IN_PROGRESS sibling wins: header goes IN_PROGRESS clearing endDate', async () => {
    arrangePosition('ON_HOLD');
    getPositionsService.main.mockResolvedValue([
      { status: 'DONE' },
      { status: 'IN_PROGRESS' },
      { status: 'ON_HOLD' },
    ]);

    await handler.main(POSITION_ID);

    expect(updateHeaderByIdService.main).toHaveBeenCalledWith(
      { id: HEADER_ID, status: 'IN_PROGRESS', endDate: null },
      undefined,
      undefined,
    );
  });

  it('case 6 — at least one ON_HOLD sibling (no IN_PROGRESS): header goes ON_HOLD clearing endDate', async () => {
    arrangePosition('IN_PROGRESS');
    getPositionsService.main.mockResolvedValue([{ status: 'DONE' }, { status: 'ON_HOLD' }]);

    await handler.main(POSITION_ID);

    expect(updateHeaderByIdService.main).toHaveBeenCalledWith(
      { id: HEADER_ID, status: 'ON_HOLD', endDate: null },
      undefined,
      undefined,
    );
  });
});
