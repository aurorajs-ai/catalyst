/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-center.module.yaml
 */
import { ProductionPlanningProductionCenter } from '@api/graphql.js';
import { ProductionPlanningFindProductionCenterByIdService } from '@app/production-planning/production-center/application/find/production-planning-find-production-center-by-id.service.js';
import { ProductionPlanningProductionCenterFieldSchema } from '@app/production-planning/production-center/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ProductionPlanningFindProductionCenterByIdHandler {
  constructor(
    private readonly findByIdService: ProductionPlanningFindProductionCenterByIdService,
  ) {}

  @Format(ProductionPlanningProductionCenterFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningProductionCenter> {
    const productionCenter = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!productionCenter) {
      throw new NotFoundException(`ProductionPlanningProductionCenter with id: ${id}, not found`);
    }

    return productionCenter;
  }
}
