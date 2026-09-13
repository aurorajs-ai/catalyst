/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-center.aurora.yaml
 */
import { Pagination } from '@api/graphql';
import { ProductionPlanningPaginateProductionCentersService } from '@app/production-planning/production-center/application/paginate/production-planning-paginate-production-centers.service';
import { ProductionPlanningProductionCenterFieldSchema } from '@app/production-planning/production-center/domain';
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
