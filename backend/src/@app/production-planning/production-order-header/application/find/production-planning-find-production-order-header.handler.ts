/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-header.module.yaml
 */
import { ProductionPlanningProductionOrderHeader } from '@api/graphql.js';
import { ProductionPlanningFindProductionOrderHeaderService } from '@app/production-planning/production-order-header/application/find/production-planning-find-production-order-header.service.js';
import { ProductionPlanningProductionOrderHeaderFieldSchema } from '@app/production-planning/production-order-header/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ProductionPlanningFindProductionOrderHeaderHandler {
  constructor(private readonly findService: ProductionPlanningFindProductionOrderHeaderService) {}

  @Format(ProductionPlanningProductionOrderHeaderFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningProductionOrderHeader> {
    const productionOrderHeader = await this.findService.main(
      queryStatement,
      constraint,
      handlerMeta,
    );

    if (!productionOrderHeader) {
      throw new NotFoundException(`ProductionPlanningProductionOrderHeader not found`);
    }

    return productionOrderHeader;
  }
}
