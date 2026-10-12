/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-center.aurora.yaml
 */
import { ProductionPlanningProductionCenter } from '@api/graphql.js';
import { ProductionPlanningFindProductionCenterService } from '@app/production-planning/production-center/application/find/production-planning-find-production-center.service.js';
import { ProductionPlanningProductionCenterFieldSchema } from '@app/production-planning/production-center/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ProductionPlanningFindProductionCenterHandler {
  constructor(private readonly findService: ProductionPlanningFindProductionCenterService) {}

  @Format(ProductionPlanningProductionCenterFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningProductionCenter> {
    const productionCenter = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!productionCenter) {
      throw new NotFoundException(`ProductionPlanningProductionCenter not found`);
    }

    return productionCenter;
  }
}
