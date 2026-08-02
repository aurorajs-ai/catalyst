/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/account-production-order-position.aurora.yaml
 */
import {
  ProductionPlanningAccountProductionOrderPosition,
  ProductionPlanningUpdateAccountProductionOrderPositionByIdInput,
} from '@api/graphql';
import {
  ProductionPlanningFindAccountProductionOrderPositionByIdService,
  ProductionPlanningUpdateAccountProductionOrderPositionByIdService,
} from '@app/production-planning/account-production-order-position';
import { ProductionPlanningAccountProductionOrderPositionFieldSchema } from '@app/production-planning/account-production-order-position/domain';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ProductionPlanningUpdateAccountProductionOrderPositionByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: ProductionPlanningUpdateAccountProductionOrderPositionByIdService,
    private readonly findByIdService: ProductionPlanningFindAccountProductionOrderPositionByIdService,
  ) {}

  @EmitEvent('productionPlanning.accountProductionOrderPosition.updated')
  @ApplySchema(ProductionPlanningAccountProductionOrderPositionFieldSchema)
  async main(
    payload: ProductionPlanningUpdateAccountProductionOrderPositionByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningAccountProductionOrderPosition> {
    const accountProductionOrderPosition = await this.findByIdService.main(
      payload.accountId,
      payload.productionOrderPositionId,
      constraint,
      handlerMeta,
    );

    if (!accountProductionOrderPosition) {
      throw new NotFoundException(
        `ProductionPlanningAccountProductionOrderPosition with accountId: ${payload.accountId}, productionOrderPositionId: ${payload.productionOrderPositionId}, not found`,
      );
    }

    const dataToUpdate = Obj.diffAtomic(payload, accountProductionOrderPosition);

    await this.updateByIdService.main(
      {
        ...dataToUpdate,
        accountId: payload.accountId,
        productionOrderPositionId: payload.productionOrderPositionId,
      },
      constraint,
      handlerMeta,
    );

    return await this.findByIdService.main(
      payload.accountId,
      payload.productionOrderPositionId,
      constraint,
      handlerMeta,
    );
  }
}
