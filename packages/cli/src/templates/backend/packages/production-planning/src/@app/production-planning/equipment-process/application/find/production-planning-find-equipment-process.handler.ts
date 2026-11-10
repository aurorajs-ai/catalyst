/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment-process.module.yaml
 */
import { ProductionPlanningEquipmentProcess } from '@api/graphql.js';
import { ProductionPlanningFindEquipmentProcessService } from '@app/production-planning/equipment-process/application/find/production-planning-find-equipment-process.service.js';
import { ProductionPlanningEquipmentProcessFieldSchema } from '@app/production-planning/equipment-process/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ProductionPlanningFindEquipmentProcessHandler {
  constructor(private readonly findService: ProductionPlanningFindEquipmentProcessService) {}

  @Format(ProductionPlanningEquipmentProcessFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningEquipmentProcess> {
    const equipmentProcess = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!equipmentProcess) {
      throw new NotFoundException(`ProductionPlanningEquipmentProcess not found`);
    }

    return equipmentProcess;
  }
}
