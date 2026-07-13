/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-header.aurora.yaml
 */
import { ProductionPlanningProductionOrderHeader } from '@api/graphql';
import {
  ProductionPlanningDeleteProductionOrderHeaderByIdService,
  ProductionPlanningFindProductionOrderHeaderByIdService,
} from '@app/production-planning/production-order-header';
import { ProductionPlanningProductionOrderHeaderFieldSchema } from '@app/production-planning/production-order-header/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ProductionPlanningDeleteProductionOrderHeaderByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: ProductionPlanningDeleteProductionOrderHeaderByIdService,
    private readonly findByIdService: ProductionPlanningFindProductionOrderHeaderByIdService,
  ) {}

  @EmitEvent('productionPlanning.productionOrderHeader.deleted')
  @Format(ProductionPlanningProductionOrderHeaderFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningProductionOrderHeader> {
    const productionOrderHeader = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!productionOrderHeader) {
      throw new NotFoundException(
        `ProductionPlanningProductionOrderHeader with id: ${id}, not found`,
      );
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return productionOrderHeader;
  }
}
