/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-header.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { ProductionPlanningPaginateProductionOrderHeadersService } from '@app/production-planning/production-order-header/application/paginate/production-planning-paginate-production-order-headers.service.js';
import { ProductionPlanningProductionOrderHeaderFieldSchema } from '@app/production-planning/production-order-header/domain/index.js';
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
