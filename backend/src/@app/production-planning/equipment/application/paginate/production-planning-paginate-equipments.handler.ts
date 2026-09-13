/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment.aurora.yaml
 */
import { Pagination } from '@api/graphql';
import { ProductionPlanningPaginateEquipmentsService } from '@app/production-planning/equipment/application/paginate/production-planning-paginate-equipments.service';
import { ProductionPlanningEquipmentFieldSchema } from '@app/production-planning/equipment/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ProductionPlanningPaginateEquipmentsHandler {
  constructor(private readonly paginateService: ProductionPlanningPaginateEquipmentsService) {}

  @Format(ProductionPlanningEquipmentFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
