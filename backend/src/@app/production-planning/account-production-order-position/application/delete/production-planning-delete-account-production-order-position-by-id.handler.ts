/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/account-production-order-position.module.yaml
 */
import { ProductionPlanningAccountProductionOrderPosition } from '@api/graphql.js';
import { ProductionPlanningDeleteAccountProductionOrderPositionByIdService } from '@app/production-planning/account-production-order-position/application/delete/production-planning-delete-account-production-order-position-by-id.service.js';
import { ProductionPlanningFindAccountProductionOrderPositionByIdService } from '@app/production-planning/account-production-order-position/application/find/production-planning-find-account-production-order-position-by-id.service.js';
import { ProductionPlanningAccountProductionOrderPositionFieldSchema } from '@app/production-planning/account-production-order-position/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ProductionPlanningDeleteAccountProductionOrderPositionByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: ProductionPlanningDeleteAccountProductionOrderPositionByIdService,
    private readonly findByIdService: ProductionPlanningFindAccountProductionOrderPositionByIdService,
  ) {}

  @EmitEvent('productionPlanning.accountProductionOrderPosition.deleted')
  @Format(ProductionPlanningAccountProductionOrderPositionFieldSchema)
  async main(
    accountId: string,
    productionOrderPositionId: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningAccountProductionOrderPosition> {
    const accountProductionOrderPosition = await this.findByIdService.main(
      accountId,
      productionOrderPositionId,
      constraint,
      handlerMeta,
    );

    if (!accountProductionOrderPosition) {
      throw new NotFoundException(
        `ProductionPlanningAccountProductionOrderPosition with accountId: ${accountId}, productionOrderPositionId: ${productionOrderPositionId}, not found`,
      );
    }

    await this.deleteByIdService.main(
      accountId,
      productionOrderPositionId,
      constraint,
      handlerMeta,
    );

    return accountProductionOrderPosition;
  }
}
