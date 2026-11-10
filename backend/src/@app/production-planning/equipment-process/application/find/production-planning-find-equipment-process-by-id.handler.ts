/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment-process.module.yaml
 */
import { ProductionPlanningEquipmentProcess } from '@api/graphql.js';
import { ProductionPlanningFindEquipmentProcessByIdService } from '@app/production-planning/equipment-process/application/find/production-planning-find-equipment-process-by-id.service.js';
import { ProductionPlanningEquipmentProcessFieldSchema } from '@app/production-planning/equipment-process/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ProductionPlanningFindEquipmentProcessByIdHandler {
  constructor(
    private readonly findByIdService: ProductionPlanningFindEquipmentProcessByIdService,
  ) {}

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

    return equipmentProcess;
  }
}
