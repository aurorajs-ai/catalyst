/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment-format.aurora.yaml
 */
import { ProductionPlanningEquipmentFormat } from '@api/graphql.js';
import { ProductionPlanningFindEquipmentFormatService } from '@app/production-planning/equipment-format/application/find/production-planning-find-equipment-format.service.js';
import { ProductionPlanningEquipmentFormatFieldSchema } from '@app/production-planning/equipment-format/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ProductionPlanningFindEquipmentFormatHandler {
  constructor(private readonly findService: ProductionPlanningFindEquipmentFormatService) {}

  @Format(ProductionPlanningEquipmentFormatFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningEquipmentFormat> {
    const equipmentFormat = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!equipmentFormat) {
      throw new NotFoundException(`ProductionPlanningEquipmentFormat not found`);
    }

    return equipmentFormat;
  }
}
