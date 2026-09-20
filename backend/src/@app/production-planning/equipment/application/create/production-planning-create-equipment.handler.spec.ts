import {
  ProductionPlanningCreateEquipmentInput,
  ProductionPlanningEquipmentTypeEnum,
} from '@api/graphql.js';
import {
  ProductionPlanningCreateEquipmentService,
  ProductionPlanningFindEquipmentByIdService,
} from '@app/production-planning/equipment/index.js';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test, TestingModule } from '@nestjs/testing';
import type { Mock } from 'vitest';
import { ProductionPlanningCreateEquipmentHandler } from './production-planning-create-equipment.handler.js';

const EQUIPMENT_ID = 'e1111111-e111-4111-8111-111111111111';
const PRODUCTION_CENTER_ID = 'c1111111-c111-4111-8111-111111111111';
const PROCESS_ID = 'p1111111-p111-4111-8111-111111111111';

const buildPayload = (
  overrides: Partial<ProductionPlanningCreateEquipmentInput> = {},
): ProductionPlanningCreateEquipmentInput => ({
  id: EQUIPMENT_ID,
  name: 'Mixer',
  processIds: [PROCESS_ID],
  type: ProductionPlanningEquipmentTypeEnum.STATIONARY,
  productionCenterId: PRODUCTION_CENTER_ID,
  roomId: null,
  ...overrides,
});

describe('ProductionPlanningCreateEquipmentHandler', () => {
  let handler: ProductionPlanningCreateEquipmentHandler;
  let createService: { main: Mock };
  let findByIdService: { main: Mock };
  let eventEmitter: { emit: Mock };

  beforeEach(async () => {
    createService = { main: vi.fn().mockResolvedValue(undefined) };
    findByIdService = { main: vi.fn().mockResolvedValue({ id: EQUIPMENT_ID }) };
    eventEmitter = { emit: vi.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProductionPlanningCreateEquipmentHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: ProductionPlanningCreateEquipmentService, useValue: createService },
        { provide: ProductionPlanningFindEquipmentByIdService, useValue: findByIdService },
      ],
    }).compile();

    handler = module.get<ProductionPlanningCreateEquipmentHandler>(
      ProductionPlanningCreateEquipmentHandler,
    );
  });

  // @rule BR-PROD-EQUIPMENT-001
  // An absent key is skipped by the FieldSchema pipeline; presence is enforced
  // by the GraphQL non-null input (`processIds: [ID!]!`), not by the handler.
  it('resolves when processIds is absent (presence is enforced by the GraphQL input contract)', async () => {
    const payload = buildPayload();
    delete (payload as Partial<ProductionPlanningCreateEquipmentInput>).processIds;

    await expect(handler.main(payload)).resolves.toEqual({ id: EQUIPMENT_ID });
    expect(createService.main).toHaveBeenCalled();
  });

  // @rule BR-PROD-EQUIPMENT-001
  // Enforced by @ApplySchema (FieldSchema sibling entry with rules.minLength),
  // which fires on handler.main() inside the TestingModule.
  it('rejects creation when processIds is an empty array', async () => {
    const payload = buildPayload({ processIds: [] });

    await expect(handler.main(payload)).rejects.toMatchObject({
      response: {
        message: expect.arrayContaining([
          expect.objectContaining({
            translation: 'production-planning.error.equipmentProcessesRequired',
          }),
        ]),
      },
    });
    expect(createService.main).not.toHaveBeenCalled();
    expect(eventEmitter.emit).not.toHaveBeenCalled();
  });

  // @rule BR-PROD-EQUIPMENT-001
  it('creates the equipment when processIds has at least one entry', async () => {
    const payload = buildPayload({ processIds: [PROCESS_ID] });

    await handler.main(payload);

    expect(createService.main).toHaveBeenCalledWith(payload, undefined);
    expect(findByIdService.main).toHaveBeenCalledWith(EQUIPMENT_ID, {}, undefined);
    expect(eventEmitter.emit).toHaveBeenCalledWith(
      'productionPlanning.equipment.created',
      expect.anything(),
    );
  });
});
