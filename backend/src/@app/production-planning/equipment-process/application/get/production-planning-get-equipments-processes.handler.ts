/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment-process.aurora.yaml
 */
import { ProductionPlanningEquipmentProcess } from '@api/graphql';
import { ProductionPlanningGetEquipmentsProcessesService } from '@app/production-planning/equipment-process/application/get/production-planning-get-equipments-processes.service';
import { ProductionPlanningEquipmentProcessFieldSchema } from '@app/production-planning/equipment-process/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ProductionPlanningGetEquipmentsProcessesHandler {
  constructor(private readonly getService: ProductionPlanningGetEquipmentsProcessesService) {}

  @Format(ProductionPlanningEquipmentProcessFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningEquipmentProcess[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
