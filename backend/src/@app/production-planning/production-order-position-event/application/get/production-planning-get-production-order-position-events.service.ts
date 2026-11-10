/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position-event.module.yaml
 */
import { ProductionPlanningProductionOrderPositionEvent } from '@api/graphql.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
// Deep import (not the module barrel): the barrel also re-exports handlers that depend on
// THIS service (e.g. get-events-by-account) — importing the repository via the barrel here
// closes a load-time cycle whose resolution order depends on which file a consumer (or test)
// touches first (see project convention: "barrel cycle metatype crash", fix = import deep to
// the leaf file).
import { ProductionPlanningDrizzleProductionOrderPositionEventRepository } from '@app/production-planning/production-order-position-event/infrastructure/drizzle/production-planning-drizzle-production-order-position-event.repository.js';

@Injectable()
export class ProductionPlanningGetProductionOrderPositionEventsService {
  constructor(
    private readonly repository: ProductionPlanningDrizzleProductionOrderPositionEventRepository,
  ) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningProductionOrderPositionEvent[]> {
    const rows = await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return rows;
  }
}
