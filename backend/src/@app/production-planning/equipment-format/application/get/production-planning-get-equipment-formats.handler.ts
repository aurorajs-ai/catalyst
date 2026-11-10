/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment-format.module.yaml
 */
import { ProductionPlanningEquipmentFormat } from '@api/graphql.js';
import { ProductionPlanningGetEquipmentFormatsService } from '@app/production-planning/equipment-format/application/get/production-planning-get-equipment-formats.service.js';
import { ProductionPlanningEquipmentFormatFieldSchema } from '@app/production-planning/equipment-format/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ProductionPlanningGetEquipmentFormatsHandler {
  constructor(private readonly getService: ProductionPlanningGetEquipmentFormatsService) {}

  @Format(ProductionPlanningEquipmentFormatFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningEquipmentFormat[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
