/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-header.module.yaml
 */
import {
  ProductionPlanningCreateProductionOrderHeaderInput,
  ProductionPlanningProductionOrderHeader,
} from '@api/graphql.js';
import { ProductionPlanningCreateProductionOrderHeaderService } from '@app/production-planning/production-order-header/application/create/production-planning-create-production-order-header.service.js';
import { ProductionPlanningFindProductionOrderHeaderByIdService } from '@app/production-planning/production-order-header/application/find/production-planning-find-production-order-header-by-id.service.js';
import { ProductionPlanningProductionOrderHeaderFieldSchema } from '@app/production-planning/production-order-header/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ProductionPlanningCreateProductionOrderHeaderHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: ProductionPlanningCreateProductionOrderHeaderService,
    private readonly findByIdService: ProductionPlanningFindProductionOrderHeaderByIdService,
  ) {}

  @EmitEvent('productionPlanning.productionOrderHeader.created')
  @ApplySchema({ schema: ProductionPlanningProductionOrderHeaderFieldSchema, operation: 'create' })
  async main(
    payload: ProductionPlanningCreateProductionOrderHeaderInput,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningProductionOrderHeader> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
