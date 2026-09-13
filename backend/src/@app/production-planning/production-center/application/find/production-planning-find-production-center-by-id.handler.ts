/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-center.aurora.yaml
 */
import { ProductionPlanningProductionCenter } from '@api/graphql';
import { ProductionPlanningFindProductionCenterByIdService } from '@app/production-planning/production-center/application/find/production-planning-find-production-center-by-id.service';
import { ProductionPlanningProductionCenterFieldSchema } from '@app/production-planning/production-center/domain';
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
