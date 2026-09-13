/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-center.aurora.yaml
 */
import { ProductionPlanningProductionCenter } from '@api/graphql';
import { ProductionPlanningGetProductionCentersService } from '@app/production-planning/production-center/application/get/production-planning-get-production-centers.service';
import { ProductionPlanningProductionCenterFieldSchema } from '@app/production-planning/production-center/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ProductionPlanningGetProductionCentersHandler {
  constructor(private readonly getService: ProductionPlanningGetProductionCentersService) {}

  @Format(ProductionPlanningProductionCenterFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningProductionCenter[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
