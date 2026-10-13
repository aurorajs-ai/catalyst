/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position.aurora.yaml
 */
import { ProductionPlanningProductionOrderPosition } from '@api/graphql.js';
import { ProductionPlanningFindProductionOrderPositionService } from '@app/production-planning/production-order-position/application/find/production-planning-find-production-order-position.service.js';
import { ProductionPlanningProductionOrderPositionFieldSchema } from '@app/production-planning/production-order-position/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ProductionPlanningFindProductionOrderPositionHandler {
  constructor(private readonly findService: ProductionPlanningFindProductionOrderPositionService) {}

  @Format(ProductionPlanningProductionOrderPositionFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningProductionOrderPosition> {
    const productionOrderPosition = await this.findService.main(
      queryStatement,
      constraint,
      handlerMeta,
    );

    if (!productionOrderPosition) {
      throw new NotFoundException(`ProductionPlanningProductionOrderPosition not found`);
    }

    return productionOrderPosition;
  }
}
