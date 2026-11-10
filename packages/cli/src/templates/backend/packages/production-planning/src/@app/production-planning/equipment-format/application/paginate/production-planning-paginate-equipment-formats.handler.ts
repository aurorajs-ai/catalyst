/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment-format.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { ProductionPlanningPaginateEquipmentFormatsService } from '@app/production-planning/equipment-format/application/paginate/production-planning-paginate-equipment-formats.service.js';
import { ProductionPlanningEquipmentFormatFieldSchema } from '@app/production-planning/equipment-format/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ProductionPlanningPaginateEquipmentFormatsHandler {
  constructor(
    private readonly paginateService: ProductionPlanningPaginateEquipmentFormatsService,
  ) {}

  @Format(ProductionPlanningEquipmentFormatFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
