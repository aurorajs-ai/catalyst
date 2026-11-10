/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position-event.module.yaml
 */
import { ProductionPlanningProductionOrderPositionEvent } from '@api/graphql.js';
import { ProductionPlanningFindProductionOrderPositionEventService } from '@app/production-planning/production-order-position-event/application/find/production-planning-find-production-order-position-event.service.js';
import { ProductionPlanningProductionOrderPositionEventFieldSchema } from '@app/production-planning/production-order-position-event/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ProductionPlanningFindProductionOrderPositionEventHandler {
  constructor(
    private readonly findService: ProductionPlanningFindProductionOrderPositionEventService,
  ) {}

  @Format(ProductionPlanningProductionOrderPositionEventFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningProductionOrderPositionEvent> {
    const productionOrderPositionEvent = await this.findService.main(
      queryStatement,
      constraint,
      handlerMeta,
    );

    if (!productionOrderPositionEvent) {
      throw new NotFoundException(`ProductionPlanningProductionOrderPositionEvent not found`);
    }

    return productionOrderPositionEvent;
  }
}
