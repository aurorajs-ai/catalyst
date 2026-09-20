/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position-event.aurora.yaml
 */
import { ProductionPlanningProductionOrderPositionEvent } from '@api/graphql.js';
import { ProductionPlanningDrizzleProductionOrderPositionEventRepository } from '@app/production-planning/production-order-position-event/infrastructure/drizzle/production-planning-drizzle-production-order-position-event.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ProductionPlanningFindProductionOrderPositionEventService {
  constructor(
    private readonly repository: ProductionPlanningDrizzleProductionOrderPositionEventRepository,
  ) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningProductionOrderPositionEvent> {
    const productionOrderPositionEvent = await this.repository.find({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return productionOrderPositionEvent;
  }
}
