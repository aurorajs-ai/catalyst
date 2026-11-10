/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/account-production-order-position.module.yaml
 */
import { ProductionPlanningAccountProductionOrderPosition } from '@api/graphql.js';
import { ProductionPlanningFindAccountProductionOrderPositionService } from '@app/production-planning/account-production-order-position/application/find/production-planning-find-account-production-order-position.service.js';
import { ProductionPlanningAccountProductionOrderPositionFieldSchema } from '@app/production-planning/account-production-order-position/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ProductionPlanningFindAccountProductionOrderPositionHandler {
  constructor(
    private readonly findService: ProductionPlanningFindAccountProductionOrderPositionService,
  ) {}

  @Format(ProductionPlanningAccountProductionOrderPositionFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningAccountProductionOrderPosition> {
    const accountProductionOrderPosition = await this.findService.main(
      queryStatement,
      constraint,
      handlerMeta,
    );

    if (!accountProductionOrderPosition) {
      throw new NotFoundException(`ProductionPlanningAccountProductionOrderPosition not found`);
    }

    return accountProductionOrderPosition;
  }
}
