import { ProductionPlanningGetProcessesService } from '@app/production-planning/process/index.js';
import { ProductionPlanningGetProductionOrderPositionEventsService } from '@app/production-planning/production-order-position-event/index.js';
import { ProductionPlanningFindProductionOrderPositionByIdService } from '@app/production-planning/production-order-position/index.js';
import { Test } from '@nestjs/testing';
import { ProductionPlanningGetProcessesProductionOrderPositionHandler } from './production-planning-get-processes-production-order-position.handler.js';

describe('ProductionPlanningGetProcessesProductionOrderPositionHandler', () => {
  let handler: ProductionPlanningGetProcessesProductionOrderPositionHandler;
  const getProcessesService = { main: vi.fn() };
  const findPositionByIdService = { main: vi.fn() };
  const getPositionEventsService = { main: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        ProductionPlanningGetProcessesProductionOrderPositionHandler,
        { provide: ProductionPlanningGetProcessesService, useValue: getProcessesService },
        {
          provide: ProductionPlanningFindProductionOrderPositionByIdService,
          useValue: findPositionByIdService,
        },
        {
          provide: ProductionPlanningGetProductionOrderPositionEventsService,
          useValue: getPositionEventsService,
        },
      ],
    }).compile();

    handler = moduleRef.get(ProductionPlanningGetProcessesProductionOrderPositionHandler);
  });

  it('BR-PROD-POSITION-006 branch 1: with no previous events, returns only processes not requiring a preceding process', async () => {
    getPositionEventsService.main.mockResolvedValue([]);
    getProcessesService.main.mockResolvedValue([{ id: '25ba9fdc-f748-4e03-bbb8-8d9596a6e2be' }]);

    const result = await handler.main('position-1');

    expect(getProcessesService.main).toHaveBeenCalledWith({
      where: {
        id: {
          in: [
            '25ba9fdc-f748-4e03-bbb8-8d9596a6e2be',
            '97833e74-f839-47c4-9875-1e07563ed594',
            'e564eaaf-8da5-4026-9eb9-d8b6c0b4b772',
          ],
        },
      },
      order: [{ field: 'name', dir: 'asc' }],
    });
    expect(findPositionByIdService.main).not.toHaveBeenCalled();
    expect(result).toEqual([{ id: '25ba9fdc-f748-4e03-bbb8-8d9596a6e2be' }]);
  });

  it('BR-PROD-POSITION-006 branch 2: with previous events and no equipment snapshot, unions with processes not requiring equipment', async () => {
    getPositionEventsService.main.mockResolvedValue([{ id: 'event-1' }]);
    findPositionByIdService.main.mockResolvedValue({ id: 'position-1', equipments: null });
    getProcessesService.main.mockResolvedValue([]);

    await handler.main('position-1');

    expect(getProcessesService.main).toHaveBeenCalledWith({
      where: {
        or: [
          {
            id: {
              in: [
                '25ba9fdc-f748-4e03-bbb8-8d9596a6e2be',
                '97833e74-f839-47c4-9875-1e07563ed594',
                'e564eaaf-8da5-4026-9eb9-d8b6c0b4b772',
              ],
            },
          },
          { isEquipmentRequired: { eq: false } },
        ],
      },
      order: [{ field: 'name', dir: 'asc' }],
    });
  });

  it('BR-PROD-POSITION-006 branch 3: with equipment snapshot assigned, also unions the snapshot processes', async () => {
    getPositionEventsService.main.mockResolvedValue([{ id: 'event-1' }]);
    findPositionByIdService.main.mockResolvedValue({
      id: 'position-1',
      equipments: [
        {
          equipmentId: 'eq-1',
          equipmentProcesses: [{ id: 'process-a' }, { id: 'process-b' }],
        },
        {
          equipmentId: 'eq-2',
          equipmentProcesses: [{ id: 'process-a' }],
        },
      ],
    });
    getProcessesService.main.mockResolvedValue([]);

    await handler.main('position-1');

    expect(getProcessesService.main).toHaveBeenCalledWith({
      where: {
        or: [
          {
            id: {
              in: [
                '25ba9fdc-f748-4e03-bbb8-8d9596a6e2be',
                '97833e74-f839-47c4-9875-1e07563ed594',
                'e564eaaf-8da5-4026-9eb9-d8b6c0b4b772',
                'process-a',
                'process-b',
              ],
            },
          },
          { isEquipmentRequired: { eq: false } },
        ],
      },
      order: [{ field: 'name', dir: 'asc' }],
    });
  });
});
