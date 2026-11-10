/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-center.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { ProductionPlanningPaginateProductionCentersService } from '@app/production-planning/production-center/application/paginate/production-planning-paginate-production-centers.service.js';
import { ProductionPlanningProductionCenterFieldSchema } from '@app/production-planning/production-center/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ProductionPlanningPaginateProductionCentersHandler {
  constructor(
    private readonly paginateService: ProductionPlanningPaginateProductionCentersService,
  ) {}

  @Format(ProductionPlanningProductionCenterFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
