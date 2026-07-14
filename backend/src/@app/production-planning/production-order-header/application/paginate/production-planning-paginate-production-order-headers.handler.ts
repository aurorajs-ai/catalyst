/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-header.aurora.yaml
 */
import { Pagination } from '@api/graphql';
import { ProductionPlanningPaginateProductionOrderHeadersService } from '@app/production-planning/production-order-header/application/paginate/production-planning-paginate-production-order-headers.service';
import { ProductionPlanningProductionOrderHeaderFieldSchema } from '@app/production-planning/production-order-header/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ProductionPlanningPaginateProductionOrderHeadersHandler {
  constructor(
    private readonly paginateService: ProductionPlanningPaginateProductionOrderHeadersService,
  ) {}

  @Format(ProductionPlanningProductionOrderHeaderFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
