/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-center.module.yaml
 */
import { ProductionPlanningDrizzleProductionCenterRepository } from '@app/production-planning/production-center/infrastructure/drizzle/production-planning-drizzle-production-center.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ProductionPlanningDeleteProductionCenterByIdService {
  constructor(private readonly repository: ProductionPlanningDrizzleProductionCenterRepository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const productionCenter = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    await this.repository.deleteById(productionCenter.id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
