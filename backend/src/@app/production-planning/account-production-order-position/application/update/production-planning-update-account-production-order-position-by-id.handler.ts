/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/account-production-order-position.aurora.yaml
 */
import {
  ProductionPlanningAccountProductionOrderPosition,
  ProductionPlanningUpdateAccountProductionOrderPositionByIdInput,
} from '@api/graphql.js';
import { ProductionPlanningFindAccountProductionOrderPositionByIdService } from '@app/production-planning/account-production-order-position/application/find/production-planning-find-account-production-order-position-by-id.service.js';
import { ProductionPlanningUpdateAccountProductionOrderPositionByIdService } from '@app/production-planning/account-production-order-position/application/update/production-planning-update-account-production-order-position-by-id.service.js';
import { ProductionPlanningAccountProductionOrderPositionFieldSchema } from '@app/production-planning/account-production-order-position/domain/index.js';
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
  @ApplySchema({
    schema: ProductionPlanningAccountProductionOrderPositionFieldSchema,
    operation: 'update',
  })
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

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // cliter/harness-rules/persistence-integrity.md.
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
