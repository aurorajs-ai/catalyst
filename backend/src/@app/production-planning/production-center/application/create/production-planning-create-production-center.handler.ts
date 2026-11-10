/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-center.module.yaml
 */
import {
  ProductionPlanningCreateProductionCenterInput,
  ProductionPlanningProductionCenter,
} from '@api/graphql.js';
import { ProductionPlanningCreateProductionCenterService } from '@app/production-planning/production-center/application/create/production-planning-create-production-center.service.js';
import { ProductionPlanningFindProductionCenterByIdService } from '@app/production-planning/production-center/application/find/production-planning-find-production-center-by-id.service.js';
import { ProductionPlanningProductionCenterFieldSchema } from '@app/production-planning/production-center/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ProductionPlanningCreateProductionCenterHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: ProductionPlanningCreateProductionCenterService,
    private readonly findByIdService: ProductionPlanningFindProductionCenterByIdService,
  ) {}

  @EmitEvent('productionPlanning.productionCenter.created')
  @ApplySchema({ schema: ProductionPlanningProductionCenterFieldSchema, operation: 'create' })
  async main(
    payload: ProductionPlanningCreateProductionCenterInput,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningProductionCenter> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
