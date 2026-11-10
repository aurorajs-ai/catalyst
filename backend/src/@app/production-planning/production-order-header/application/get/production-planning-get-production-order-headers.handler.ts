/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-header.module.yaml
 */
import { ProductionPlanningProductionOrderHeader } from '@api/graphql.js';
import { ProductionPlanningGetProductionOrderHeadersService } from '@app/production-planning/production-order-header/application/get/production-planning-get-production-order-headers.service.js';
import { ProductionPlanningProductionOrderHeaderFieldSchema } from '@app/production-planning/production-order-header/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ProductionPlanningGetProductionOrderHeadersHandler {
  constructor(private readonly getService: ProductionPlanningGetProductionOrderHeadersService) {}

  @Format(ProductionPlanningProductionOrderHeaderFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningProductionOrderHeader[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
