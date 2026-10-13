/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment-format.aurora.yaml
 */
import { ProductionPlanningEquipmentFormat } from '@api/graphql.js';
import { ProductionPlanningFindEquipmentFormatByIdService } from '@app/production-planning/equipment-format/application/find/production-planning-find-equipment-format-by-id.service.js';
import { ProductionPlanningEquipmentFormatFieldSchema } from '@app/production-planning/equipment-format/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ProductionPlanningFindEquipmentFormatByIdHandler {
  constructor(private readonly findByIdService: ProductionPlanningFindEquipmentFormatByIdService) {}

  @Format(ProductionPlanningEquipmentFormatFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningEquipmentFormat> {
    const equipmentFormat = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!equipmentFormat) {
      throw new NotFoundException(`ProductionPlanningEquipmentFormat with id: ${id}, not found`);
    }

    return equipmentFormat;
  }
}
