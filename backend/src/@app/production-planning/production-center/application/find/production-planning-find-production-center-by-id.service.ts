/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-center.aurora.yaml
 */
import { ProductionPlanningProductionCenter } from '@api/graphql';
import { ProductionPlanningDrizzleProductionCenterRepository } from '@app/production-planning/production-center';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ProductionPlanningFindProductionCenterByIdService {
  constructor(private readonly repository: ProductionPlanningDrizzleProductionCenterRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningProductionCenter> {
    return await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });
  }
}
