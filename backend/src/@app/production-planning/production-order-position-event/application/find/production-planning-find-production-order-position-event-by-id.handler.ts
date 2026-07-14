/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position-event.aurora.yaml
 */
import { ProductionPlanningProductionOrderPositionEvent } from '@api/graphql';
import { ProductionPlanningFindProductionOrderPositionEventByIdService } from '@app/production-planning/production-order-position-event/application/find/production-planning-find-production-order-position-event-by-id.service';
import { ProductionPlanningProductionOrderPositionEventFieldSchema } from '@app/production-planning/production-order-position-event/domain';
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
