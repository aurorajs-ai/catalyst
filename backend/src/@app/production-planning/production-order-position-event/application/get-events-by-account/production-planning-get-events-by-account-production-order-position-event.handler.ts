/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position-event.module.yaml
 */
import { ProductionPlanningProductionOrderPositionEvent } from '@api/graphql.js';
// Deep imports (not the module barrel): the barrel also re-exports this handler and other
// handlers depending on the same service — going through the barrel here would close a
// load-time cycle (see project convention: "barrel cycle metatype crash").
import { ProductionPlanningGetProductionOrderPositionEventsService } from '../get/production-planning-get-production-order-position-events.service.js';
import { ProductionPlanningProductionOrderPositionEventFieldSchema } from '../../domain/index.js';
import { Format, HandlerMeta, QueryStatement, WhereClause } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

/**
 * Delegates to the STANDARD `get` service (same repository call the generic `get` handler
 * uses — no duplicated read logic), scoping the result to the authenticated operator's own
 * events. Both the REST controller and the GraphQL resolver resolve `accountId` from
 * `@CurrentAccount()` and forward it here — neither transport builds the constraint itself.
 */
@Injectable()
export class ProductionPlanningGetEventsByAccountProductionOrderPositionEventHandler {
  constructor(
    private readonly getEventsService: ProductionPlanningGetProductionOrderPositionEventsService,
  ) {}

  @Format(ProductionPlanningProductionOrderPositionEventFieldSchema)
  async main(
    accountId: string,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningProductionOrderPositionEvent[]> {
    const accountFilter: WhereClause = { accountId: { eq: accountId } };
    const accountConstraint: QueryStatement = {
      ...constraint,
      where: constraint?.where ? { and: [constraint.where, accountFilter] } : accountFilter,
    };

    return await this.getEventsService.main(queryStatement, accountConstraint, handlerMeta);
  }
}
