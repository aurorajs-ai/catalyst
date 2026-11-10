/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position.module.yaml
 */
import { ProductionPlanningCreateProductionOrderPositionInput } from '@api/graphql.js';
import { ProductionPlanningCreateProductionOrderPositionsService } from '@app/production-planning/production-order-position/application/create/production-planning-create-production-order-positions.service.js';
import { ProductionPlanningProductionOrderPositionFieldSchema } from '@app/production-planning/production-order-position/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ProductionPlanningCreateProductionOrderPositionsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: ProductionPlanningCreateProductionOrderPositionsService,
  ) {}

  @EmitEvent('productionPlanning.productionOrderPosition.created', { returnInputPayload: true })
  @ApplySchema({
    schema: ProductionPlanningProductionOrderPositionFieldSchema,
    operation: 'create',
  })
  async main(
    payload: ProductionPlanningCreateProductionOrderPositionInput[],
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    await this.createService.main(payload, handlerMeta);

    return true;
  }
}
