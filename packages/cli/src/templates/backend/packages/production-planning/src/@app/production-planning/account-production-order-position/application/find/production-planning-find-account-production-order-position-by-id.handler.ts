/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/account-production-order-position.aurora.yaml
 */
import { ProductionPlanningAccountProductionOrderPosition } from '@api/graphql.js';
import { ProductionPlanningFindAccountProductionOrderPositionByIdService } from '@app/production-planning/account-production-order-position/application/find/production-planning-find-account-production-order-position-by-id.service.js';
import { ProductionPlanningAccountProductionOrderPositionFieldSchema } from '@app/production-planning/account-production-order-position/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ProductionPlanningFindAccountProductionOrderPositionByIdHandler {
  constructor(
    private readonly findByIdService: ProductionPlanningFindAccountProductionOrderPositionByIdService,
  ) {}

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

    return accountProductionOrderPosition;
  }
}
