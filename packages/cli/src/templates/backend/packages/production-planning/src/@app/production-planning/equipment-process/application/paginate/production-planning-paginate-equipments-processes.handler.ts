/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment-process.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { ProductionPlanningPaginateEquipmentsProcessesService } from '@app/production-planning/equipment-process/application/paginate/production-planning-paginate-equipments-processes.service.js';
import { ProductionPlanningEquipmentProcessFieldSchema } from '@app/production-planning/equipment-process/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ProductionPlanningPaginateEquipmentsProcessesHandler {
  constructor(
    private readonly paginateService: ProductionPlanningPaginateEquipmentsProcessesService,
  ) {}

  @Format(ProductionPlanningEquipmentProcessFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
