/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position-event.aurora.yaml
 */
import { ProductionPlanningProductionOrderPositionEvent } from '@api/graphql.js';
// Deep import (not the module barrel): the module barrel also re-exports the
// get-events-by-account handler, which depends on THIS handler — importing the service via the
// barrel here would close a load-time cycle (see project convention: "barrel cycle metatype
// crash", fix = import deep to the leaf file).
import { ProductionPlanningGetProductionOrderPositionEventsService } from '@app/production-planning/production-order-position-event/application/get/production-planning-get-production-order-position-events.service.js';
import { ProductionPlanningProductionOrderPositionEventFieldSchema } from '@app/production-planning/production-order-position-event/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ProductionPlanningGetProductionOrderPositionEventsHandler {
  constructor(
    private readonly getService: ProductionPlanningGetProductionOrderPositionEventsService,
  ) {}

  @Format(ProductionPlanningProductionOrderPositionEventFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningProductionOrderPositionEvent[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
