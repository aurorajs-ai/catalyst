import { BadRequestException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';
import {
  ProductionPlanningCreateProductionOrderPositionService,
  ProductionPlanningFindProductionOrderPositionByIdService,
} from '@app/production-planning/production-order-position/index.js';
import {
  ProductionPlanningFindProductionOrderHeaderByIdService,
  ProductionPlanningUpdateProductionOrderHeaderByIdService,
} from '@app/production-planning/production-order-header/index.js';
import { ProductionPlanningCreateProductionOrderPositionHandler } from './production-planning-create-production-order-position.handler.js';

describe('ProductionPlanningCreateProductionOrderPositionHandler', () => {
  let handler: ProductionPlanningCreateProductionOrderPositionHandler;
  const createService = { main: vi.fn() };
  const findPositionByIdService = { main: vi.fn() };
  const findHeaderByIdService = { main: vi.fn() };
  const updateHeaderByIdService = { main: vi.fn() };
  const eventEmitter = { emit: vi.fn() }; // MANDATORY — @EmitEvent reads this.eventEmitter

  // @ApplySchema fires inside TestingModule: the payload must satisfy the FieldSchema.
  const POSITION_ID = 'c1e2c3d4-0000-4000-8000-000000000001';
  const HEADER_ID = 'c1e2c3d4-0000-4000-8000-000000000002';

  // `status` NO viaja en el payload: es readonly, y @ApplySchema rechaza el campo.
  // El handler es quien lo fuerza a PENDING al llamar al servicio.
  const basePayload = {
    id: POSITION_ID,
    productionOrderHeaderId: HEADER_ID,
  } as never;

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        ProductionPlanningCreateProductionOrderPositionHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: ProductionPlanningCreateProductionOrderPositionService, useValue: createService },
        {
          provide: ProductionPlanningFindProductionOrderPositionByIdService,
          useValue: findPositionByIdService,
        },
        { provide: ProductionPlanningFindProductionOrderHeaderByIdService, useValue: findHeaderByIdService },
        {
          provide: ProductionPlanningUpdateProductionOrderHeaderByIdService,
          useValue: updateHeaderByIdService,
        },
      ],
    }).compile();

    handler = moduleRef.get(ProductionPlanningCreateProductionOrderPositionHandler);
  });

  it('BR-PROD-HEADER-006 guard: rejects creating a position on a CANCELLED header before persisting anything', async () => {
    findHeaderByIdService.main.mockResolvedValue({ id: HEADER_ID, status: 'CANCELLED' });

    await expect(handler.main(basePayload)).rejects.toThrow(BadRequestException);
    expect(createService.main).not.toHaveBeenCalled();
    expect(updateHeaderByIdService.main).not.toHaveBeenCalled();
  });

  it('creates the position forcing status=PENDING without touching the header when it is not DONE', async () => {
    findHeaderByIdService.main.mockResolvedValue({ id: HEADER_ID, status: 'IN_PROGRESS' });
    findPositionByIdService.main.mockResolvedValue({ id: POSITION_ID });

    const result = await handler.main(basePayload);

    expect(createService.main).toHaveBeenCalledWith(
      expect.objectContaining({ id: POSITION_ID, status: 'PENDING' }),
      undefined,
    );
    expect(updateHeaderByIdService.main).not.toHaveBeenCalled();
    expect(result).toMatchObject({ id: POSITION_ID });
  });

  it('BR-PROD-HEADER-006 reopen cascade: creating a position on a DONE header reverts it to PENDING clearing endDate (startDate preserved)', async () => {
    findHeaderByIdService.main.mockResolvedValue({ id: HEADER_ID, status: 'DONE' });
    findPositionByIdService.main.mockResolvedValue({ id: POSITION_ID });

    await handler.main(basePayload);

    expect(updateHeaderByIdService.main).toHaveBeenCalledWith(
      { id: HEADER_ID, status: 'PENDING', endDate: null },
      undefined,
      undefined,
    );
    // Only status + endDate are rewritten — startDate/totals preserved.
    const cascadePayload = updateHeaderByIdService.main.mock.calls[0][0];
    expect(Object.keys(cascadePayload).sort()).toEqual(['endDate', 'id', 'status']);
  });
});
