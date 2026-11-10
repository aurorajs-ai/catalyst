/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/account-production-order-position.module.yaml
 */
import { ProductionPlanningDrizzleAccountProductionOrderPositionRepository } from '@app/production-planning/account-production-order-position/infrastructure/drizzle/production-planning-drizzle-account-production-order-position.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ProductionPlanningDeleteAccountProductionOrderPositionByIdService {
  constructor(
    private readonly repository: ProductionPlanningDrizzleAccountProductionOrderPositionRepository,
  ) {}

  async main(
    accountId: string,
    productionOrderPositionId: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    const accountProductionOrderPosition = await this.repository.findById(undefined, {
      constraint,
      handlerMeta,
      findArguments: {
        accountId: accountId,
        productionOrderPositionId: productionOrderPositionId,
      },
    });

    await this.repository.deleteById(undefined, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
      findArguments: {
        accountId: accountProductionOrderPosition.accountId,
        productionOrderPositionId: accountProductionOrderPosition.productionOrderPositionId,
      },
    });
  }
}
