/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/account-production-order-position.aurora.yaml
 */
import {
  ProductionPlanningAccountProductionOrderPosition,
  ProductionPlanningCreateAccountProductionOrderPositionInput,
} from '@api/graphql.js';
import { ProductionPlanningCreateAccountProductionOrderPositionService } from '@app/production-planning/account-production-order-position/application/create/production-planning-create-account-production-order-position.service.js';
import { ProductionPlanningFindAccountProductionOrderPositionByIdService } from '@app/production-planning/account-production-order-position/application/find/production-planning-find-account-production-order-position-by-id.service.js';
import { ProductionPlanningAccountProductionOrderPositionFieldSchema } from '@app/production-planning/account-production-order-position/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ProductionPlanningCreateAccountProductionOrderPositionHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: ProductionPlanningCreateAccountProductionOrderPositionService,
    private readonly findByIdService: ProductionPlanningFindAccountProductionOrderPositionByIdService,
  ) {}

  @EmitEvent('productionPlanning.accountProductionOrderPosition.created')
  @ApplySchema({
    schema: ProductionPlanningAccountProductionOrderPositionFieldSchema,
    operation: 'create',
  })
  async main(
    payload: ProductionPlanningCreateAccountProductionOrderPositionInput,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningAccountProductionOrderPosition> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(
      payload.accountId,
      payload.productionOrderPositionId,
      {},
      handlerMeta,
    );
  }
}
