/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position.module.yaml
 */
import { ProductionPlanningProductionOrderPosition } from '@api/graphql.js';
import { ProductionPlanningGetProductionOrderPositionsService } from '@app/production-planning/production-order-position/application/get/production-planning-get-production-order-positions.service.js';
import { ProductionPlanningProductionOrderPositionFieldSchema } from '@app/production-planning/production-order-position/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ProductionPlanningGetProductionOrderPositionsHandler {
  constructor(private readonly getService: ProductionPlanningGetProductionOrderPositionsService) {}

  @Format(ProductionPlanningProductionOrderPositionFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningProductionOrderPosition[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
