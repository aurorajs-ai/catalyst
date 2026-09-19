/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment.aurora.yaml
 */
import {
  ProductionPlanningEquipment,
  ProductionPlanningUpdateEquipmentByIdInput,
} from '@api/graphql.js';
import { ProductionPlanningFindEquipmentByIdService } from '@app/production-planning/equipment/application/find/production-planning-find-equipment-by-id.service.js';
import { ProductionPlanningUpdateEquipmentByIdService } from '@app/production-planning/equipment/application/update/production-planning-update-equipment-by-id.service.js';
import { ProductionPlanningEquipmentFieldSchema } from '@app/production-planning/equipment/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ProductionPlanningUpdateEquipmentByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: ProductionPlanningUpdateEquipmentByIdService,
    private readonly findByIdService: ProductionPlanningFindEquipmentByIdService,
  ) {}

  @EmitEvent('productionPlanning.equipment.updated')
  @ApplySchema({ schema: ProductionPlanningEquipmentFieldSchema, operation: 'update' })
  async main(
    payload: ProductionPlanningUpdateEquipmentByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningEquipment> {
    const equipment = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!equipment) {
      throw new NotFoundException(`ProductionPlanningEquipment with id: ${payload.id}, not found`);
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // cliter/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, equipment);
    await this.updateByIdService.main(
      {
        ...dataToUpdate,
        id: payload.id,
      },
      constraint,
      handlerMeta,
    );

    return await this.findByIdService.main(payload.id, constraint, handlerMeta);
  }
}
