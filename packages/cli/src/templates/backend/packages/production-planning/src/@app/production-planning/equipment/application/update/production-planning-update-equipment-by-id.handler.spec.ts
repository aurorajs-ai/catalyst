import { ProductionPlanningUpdateEquipmentByIdInput } from '@api/graphql.js';
import {
  ProductionPlanningFindEquipmentByIdService,
  ProductionPlanningUpdateEquipmentByIdService,
} from '@app/production-planning/equipment/index.js';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test, TestingModule } from '@nestjs/testing';
import type { Mock } from 'vitest';
import { ProductionPlanningUpdateEquipmentByIdHandler } from './production-planning-update-equipment-by-id.handler.js';

const EQUIPMENT_ID = 'e1111111-e111-4111-8111-111111111111';
const PROCESS_ID = 'p1111111-p111-4111-8111-111111111111';

const buildPayload = (
  overrides: Partial<ProductionPlanningUpdateEquipmentByIdInput> = {},
): ProductionPlanningUpdateEquipmentByIdInput => ({
  id: EQUIPMENT_ID,
  ...overrides,
});

const existingEquipment = { id: EQUIPMENT_ID, name: 'Mixer' };

describe('ProductionPlanningUpdateEquipmentByIdHandler', () => {
  let handler: ProductionPlanningUpdateEquipmentByIdHandler;
  let updateByIdService: { main: Mock };
  let findByIdService: { main: Mock };
  let eventEmitter: { emit: Mock };

  beforeEach(async () => {
    updateByIdService = { main: vi.fn().mockResolvedValue(undefined) };
    findByIdService = { main: vi.fn().mockResolvedValue(existingEquipment) };
    eventEmitter = { emit: vi.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProductionPlanningUpdateEquipmentByIdHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: ProductionPlanningUpdateEquipmentByIdService, useValue: updateByIdService },
        { provide: ProductionPlanningFindEquipmentByIdService, useValue: findByIdService },
      ],
    }).compile();

    handler = module.get<ProductionPlanningUpdateEquipmentByIdHandler>(
      ProductionPlanningUpdateEquipmentByIdHandler,
    );
  });

  // @rule BR-PROD-EQUIPMENT-001
  it('passes through when processIds is absent (do not touch processes)', async () => {
    const payload = buildPayload({ name: 'Mixer v2' });

    await handler.main(payload);

    expect(updateByIdService.main).toHaveBeenCalledTimes(1);
    const [dataToUpdate] = updateByIdService.main.mock.calls[0];
    expect(dataToUpdate).not.toHaveProperty('processIds');
    expect(eventEmitter.emit).toHaveBeenCalledWith(
      'productionPlanning.equipment.updated',
      expect.anything(),
    );
  });

  // @rule BR-PROD-EQUIPMENT-001
  // Enforced by @ApplySchema (FieldSchema sibling entry with rules.minLength),
  // which fires on handler.main() inside the TestingModule.
  it('rejects when processIds is present but empty (would clear the relation)', async () => {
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
    expect(updateByIdService.main).not.toHaveBeenCalled();
    expect(eventEmitter.emit).not.toHaveBeenCalled();
  });

  // @rule BR-PROD-EQUIPMENT-001 — since the FieldSchema sibling entry is
  // nullable:false, an explicit null is rejected by @ApplySchema. Stricter
  // than the old interim hand-guard (which let null through because the
  // repository ignored it): null can no longer sneak in as a would-be
  // clearing value. Absent key remains the only "do not touch" signal.
  it('rejects when processIds is explicitly null (null cannot clear a required relation)', async () => {
    const payload = buildPayload({ processIds: null });

    await expect(handler.main(payload)).rejects.toBeInstanceOf(BadRequestException);
    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  // @rule BR-PROD-EQUIPMENT-001
  it('updates through when processIds has at least one entry', async () => {
    const payload = buildPayload({ processIds: [PROCESS_ID] });

    await handler.main(payload);

    expect(updateByIdService.main).toHaveBeenCalledTimes(1);
    const [dataToUpdate] = updateByIdService.main.mock.calls[0];
    expect(dataToUpdate.processIds).toEqual([PROCESS_ID]);
  });

  it('throws NotFoundException when the equipment does not exist', async () => {
    findByIdService.main.mockResolvedValueOnce(null);

    await expect(handler.main(buildPayload({ name: 'X' }))).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  it('throws BadRequestException (not NotFoundException) for the empty-processIds guard even when equipment exists', async () => {
    const payload = buildPayload({ processIds: [] });

    await expect(handler.main(payload)).rejects.toBeInstanceOf(BadRequestException);
  });
});
