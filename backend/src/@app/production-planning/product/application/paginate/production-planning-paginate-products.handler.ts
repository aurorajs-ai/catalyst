/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/product.aurora.yaml
 */
import { Pagination } from '@api/graphql';
import { ProductionPlanningPaginateProductsService } from '@app/production-planning/product/application/paginate/production-planning-paginate-products.service';
import { ProductionPlanningProductFieldSchema } from '@app/production-planning/product/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ProductionPlanningPaginateProductsHandler {
  constructor(private readonly paginateService: ProductionPlanningPaginateProductsService) {}

  @Format(ProductionPlanningProductFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
