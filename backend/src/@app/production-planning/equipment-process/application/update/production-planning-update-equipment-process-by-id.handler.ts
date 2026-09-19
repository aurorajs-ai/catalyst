/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment-process.aurora.yaml
 */
import {
  ProductionPlanningEquipmentProcess,
  ProductionPlanningUpdateEquipmentProcessByIdInput,
} from '@api/graphql.js';
import { ProductionPlanningFindEquipmentProcessByIdService } from '@app/production-planning/equipment-process/application/find/production-planning-find-equipment-process-by-id.service.js';
import { ProductionPlanningUpdateEquipmentProcessByIdService } from '@app/production-planning/equipment-process/application/update/production-planning-update-equipment-process-by-id.service.js';
import { ProductionPlanningEquipmentProcessFieldSchema } from '@app/production-planning/equipment-process/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ProductionPlanningUpdateEquipmentProcessByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: ProductionPlanningUpdateEquipmentProcessByIdService,
    private readonly findByIdService: ProductionPlanningFindEquipmentProcessByIdService,
  ) {}

  @EmitEvent('productionPlanning.equipmentProcess.updated')
  @ApplySchema({ schema: ProductionPlanningEquipmentProcessFieldSchema, operation: 'update' })
  async main(
    payload: ProductionPlanningUpdateEquipmentProcessByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningEquipmentProcess> {
    const equipmentProcess = await this.findByIdService.main(
      payload.equipmentId,
      payload.processId,
      constraint,
      handlerMeta,
    );

    if (!equipmentProcess) {
      throw new NotFoundException(
        `ProductionPlanningEquipmentProcess with equipmentId: ${payload.equipmentId}, processId: ${payload.processId}, not found`,
      );
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // cliter/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, equipmentProcess);
    await this.updateByIdService.main(
      {
        ...dataToUpdate,
        equipmentId: payload.equipmentId,
        processId: payload.processId,
      },
      constraint,
      handlerMeta,
    );

    return await this.findByIdService.main(
      payload.equipmentId,
      payload.processId,
      constraint,
      handlerMeta,
    );
  }
}
