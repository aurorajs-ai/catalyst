/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment.module.yaml
 */
import { ProductionPlanningEquipment } from '@api/graphql.js';
import { ProductionPlanningGetEquipmentsService } from '@app/production-planning/equipment/application/get/production-planning-get-equipments.service.js';
import { ProductionPlanningEquipmentFieldSchema } from '@app/production-planning/equipment/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ProductionPlanningGetEquipmentsHandler {
  constructor(private readonly getService: ProductionPlanningGetEquipmentsService) {}

  @Format(ProductionPlanningEquipmentFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningEquipment[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
