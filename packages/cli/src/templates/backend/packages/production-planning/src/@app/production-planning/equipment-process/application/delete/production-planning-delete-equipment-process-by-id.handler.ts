/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment-process.module.yaml
 */
import { ProductionPlanningEquipmentProcess } from '@api/graphql.js';
import { ProductionPlanningDeleteEquipmentProcessByIdService } from '@app/production-planning/equipment-process/application/delete/production-planning-delete-equipment-process-by-id.service.js';
import { ProductionPlanningFindEquipmentProcessByIdService } from '@app/production-planning/equipment-process/application/find/production-planning-find-equipment-process-by-id.service.js';
import { ProductionPlanningEquipmentProcessFieldSchema } from '@app/production-planning/equipment-process/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ProductionPlanningDeleteEquipmentProcessByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: ProductionPlanningDeleteEquipmentProcessByIdService,
    private readonly findByIdService: ProductionPlanningFindEquipmentProcessByIdService,
  ) {}

  @EmitEvent('productionPlanning.equipmentProcess.deleted')
  @Format(ProductionPlanningEquipmentProcessFieldSchema)
  async main(
    equipmentId: string,
    processId: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningEquipmentProcess> {
    const equipmentProcess = await this.findByIdService.main(
      equipmentId,
      processId,
      constraint,
      handlerMeta,
    );

    if (!equipmentProcess) {
      throw new NotFoundException(
        `ProductionPlanningEquipmentProcess with equipmentId: ${equipmentId}, processId: ${processId}, not found`,
      );
    }

    await this.deleteByIdService.main(equipmentId, processId, constraint, handlerMeta);

    return equipmentProcess;
  }
}
