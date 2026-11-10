/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-header.module.yaml
 */
import { ProductionPlanningProductionOrderHeader } from '@api/graphql.js';
import { ProductionPlanningDeleteProductionOrderHeaderByIdService } from '@app/production-planning/production-order-header/application/delete/production-planning-delete-production-order-header-by-id.service.js';
import { ProductionPlanningFindProductionOrderHeaderByIdService } from '@app/production-planning/production-order-header/application/find/production-planning-find-production-order-header-by-id.service.js';
import { ProductionPlanningProductionOrderHeaderFieldSchema } from '@app/production-planning/production-order-header/domain/index.js';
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
