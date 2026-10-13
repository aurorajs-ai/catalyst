/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-header.aurora.yaml
 */
import { ProductionPlanningDrizzleProductionOrderHeaderRepository } from '@app/production-planning/production-order-header/infrastructure/drizzle/production-planning-drizzle-production-order-header.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ProductionPlanningDeleteProductionOrderHeaderByIdService {
  constructor(
    private readonly repository: ProductionPlanningDrizzleProductionOrderHeaderRepository,
  ) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const productionOrderHeader = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    await this.repository.deleteById(productionOrderHeader.id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
