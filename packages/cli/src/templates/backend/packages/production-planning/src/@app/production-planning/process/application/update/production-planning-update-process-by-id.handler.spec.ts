import { ProductionPlanningUpdateProcessByIdInput } from '@api/graphql.js';
import { ProductionPlanningFindEquipmentProcessService } from '@app/production-planning/equipment-process/index.js';
import {
  ProductionPlanningFindProcessByIdService,
  ProductionPlanningUpdateProcessByIdService,
} from '@app/production-planning/process/index.js';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test, TestingModule } from '@nestjs/testing';
import type { Mock } from 'vitest';
import { ProductionPlanningUpdateProcessByIdHandler } from './production-planning-update-process-by-id.handler.js';

const PROCESS_ID = 'a1111111-a111-4111-8111-111111111111';
const EQUIPMENT_ID = 'e1111111-e111-4111-8111-111111111111';

const buildPayload = (
  overrides: Partial<ProductionPlanningUpdateProcessByIdInput> = {},
): ProductionPlanningUpdateProcessByIdInput => ({
  id: PROCESS_ID,
  ...overrides,
});

describe('ProductionPlanningUpdateProcessByIdHandler — BR-PROD-EQUIPMENT-002', () => {
  let handler: ProductionPlanningUpdateProcessByIdHandler;
  let updateByIdService: { main: Mock };
  let findByIdService: { main: Mock };
  let findEquipmentProcessService: { main: Mock };
  let eventEmitter: { emit: Mock };

  beforeEach(async () => {
    updateByIdService = { main: vi.fn().mockResolvedValue(undefined) };
    findByIdService = { main: vi.fn() };
    findEquipmentProcessService = { main: vi.fn().mockResolvedValue(null) };
    eventEmitter = { emit: vi.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProductionPlanningUpdateProcessByIdHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: ProductionPlanningUpdateProcessByIdService, useValue: updateByIdService },
        { provide: ProductionPlanningFindProcessByIdService, useValue: findByIdService },
        {
          provide: ProductionPlanningFindEquipmentProcessService,
          useValue: findEquipmentProcessService,
        },
      ],
    }).compile();

    handler = module.get<ProductionPlanningUpdateProcessByIdHandler>(
      ProductionPlanningUpdateProcessByIdHandler,
    );
  });

  // @rule BR-PROD-EQUIPMENT-002
  it('rejects true→false when the process is assigned to at least one equipment', async () => {
    findByIdService.main.mockResolvedValue({
      id: PROCESS_ID,
      name: 'Mixing',
      isEquipmentRequired: true,
    });
    findEquipmentProcessService.main.mockResolvedValue({
      equipmentId: EQUIPMENT_ID,
      processId: PROCESS_ID,
    });

    const payload = buildPayload({ isEquipmentRequired: false });

    let thrown: BadRequestException | undefined;
    try {
      await handler.main(payload);
    } catch (error) {
      thrown = error as BadRequestException;
    }

    expect(thrown).toBeInstanceOf(BadRequestException);
    expect(thrown?.getResponse()).toEqual(
      expect.objectContaining({
        statusCode: 400,
        translation: 'production-planning.error.processEquipmentRequiredInUse',
      }),
    );
    expect(findEquipmentProcessService.main).toHaveBeenCalledWith(
      expect.objectContaining({ where: { processId: { eq: PROCESS_ID } } }),
    );
    expect(updateByIdService.main).not.toHaveBeenCalled();
    expect(eventEmitter.emit).not.toHaveBeenCalled();
  });

  // @rule BR-PROD-EQUIPMENT-002
  it('allows true→false when no equipment is assigned to the process', async () => {
    findByIdService.main.mockResolvedValue({
      id: PROCESS_ID,
      name: 'Mixing',
      isEquipmentRequired: true,
    });
    findEquipmentProcessService.main.mockResolvedValue(null);

    const payload = buildPayload({ isEquipmentRequired: false });

    await handler.main(payload);

    expect(updateByIdService.main).toHaveBeenCalledTimes(1);
    expect(eventEmitter.emit).toHaveBeenCalledWith(
      'productionPlanning.process.updated',
      expect.anything(),
    );
  });

  // @rule BR-PROD-EQUIPMENT-002 — an already-false process stays editable even with
  // legacy invalid assignments; only the true→false TRANSITION is guarded.
  it('allows updating another field when the process is already isEquipmentRequired=false and assigned', async () => {
    findByIdService.main.mockResolvedValue({
      id: PROCESS_ID,
      name: 'Mixing',
      isEquipmentRequired: false,
    });
    findEquipmentProcessService.main.mockResolvedValue({
      equipmentId: EQUIPMENT_ID,
      processId: PROCESS_ID,
    });

    const payload = buildPayload({ name: 'Mixing v2', isEquipmentRequired: false });

    await handler.main(payload);

    expect(updateByIdService.main).toHaveBeenCalledTimes(1);
    expect(findEquipmentProcessService.main).not.toHaveBeenCalled();
  });

  // @rule BR-PROD-EQUIPMENT-002 — no true→false transition when the payload keeps
  // isEquipmentRequired=true (the UI sends this when the checkbox stays ticked); the
  // pivot must not be queried and the update proceeds.
  it('allows updating another field when isEquipmentRequired stays true and the process is assigned', async () => {
    findByIdService.main.mockResolvedValue({
      id: PROCESS_ID,
      name: 'Mixing',
      isEquipmentRequired: true,
    });
    findEquipmentProcessService.main.mockResolvedValue({
      equipmentId: EQUIPMENT_ID,
      processId: PROCESS_ID,
    });

    const payload = buildPayload({ name: 'Mixing v2', isEquipmentRequired: true });

    await handler.main(payload);

    expect(updateByIdService.main).toHaveBeenCalledTimes(1);
    expect(findEquipmentProcessService.main).not.toHaveBeenCalled();
  });

  it('throws NotFoundException when the process does not exist', async () => {
    findByIdService.main.mockResolvedValue(null);

    await expect(handler.main(buildPayload({ name: 'X' }))).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(updateByIdService.main).not.toHaveBeenCalled();
  });
});
