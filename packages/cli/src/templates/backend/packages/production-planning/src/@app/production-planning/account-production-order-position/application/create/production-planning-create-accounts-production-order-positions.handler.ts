/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/account-production-order-position.module.yaml
 */
import { ProductionPlanningCreateAccountProductionOrderPositionInput } from '@api/graphql.js';
import { ProductionPlanningCreateAccountsProductionOrderPositionsService } from '@app/production-planning/account-production-order-position/application/create/production-planning-create-accounts-production-order-positions.service.js';
import { ProductionPlanningAccountProductionOrderPositionFieldSchema } from '@app/production-planning/account-production-order-position/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ProductionPlanningCreateAccountsProductionOrderPositionsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: ProductionPlanningCreateAccountsProductionOrderPositionsService,
  ) {}

  @EmitEvent('productionPlanning.accountProductionOrderPosition.created', {
    returnInputPayload: true,
  })
  @ApplySchema({
    schema: ProductionPlanningAccountProductionOrderPositionFieldSchema,
    operation: 'create',
  })
  async main(
    payload: ProductionPlanningCreateAccountProductionOrderPositionInput[],
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    await this.createService.main(payload, handlerMeta);

    return true;
  }
}
