/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position-event.module.yaml
 */
import { ProductionPlanningProductionOrderPositionEvent } from '@api/graphql.js';
import { ProductionPlanningFindProductionOrderPositionEventByIdService } from '@app/production-planning/production-order-position-event/application/find/production-planning-find-production-order-position-event-by-id.service.js';
import { ProductionPlanningProductionOrderPositionEventFieldSchema } from '@app/production-planning/production-order-position-event/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ProductionPlanningFindProductionOrderPositionEventByIdHandler {
  constructor(
    private readonly findByIdService: ProductionPlanningFindProductionOrderPositionEventByIdService,
  ) {}

  @Format(ProductionPlanningProductionOrderPositionEventFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningProductionOrderPositionEvent> {
    const productionOrderPositionEvent = await this.findByIdService.main(
      id,
      constraint,
      handlerMeta,
    );

    if (!productionOrderPositionEvent) {
      throw new NotFoundException(
        `ProductionPlanningProductionOrderPositionEvent with id: ${id}, not found`,
      );
    }

    return productionOrderPositionEvent;
  }
}
