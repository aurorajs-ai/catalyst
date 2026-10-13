/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position.aurora.yaml
 */
import { ProductionPlanningProductionOrderPosition } from '@api/graphql.js';
import { ProductionPlanningFindProductionOrderPositionByIdService } from '@app/production-planning/production-order-position/application/find/production-planning-find-production-order-position-by-id.service.js';
import { ProductionPlanningProductionOrderPositionFieldSchema } from '@app/production-planning/production-order-position/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ProductionPlanningFindProductionOrderPositionByIdHandler {
  constructor(
    private readonly findByIdService: ProductionPlanningFindProductionOrderPositionByIdService,
  ) {}

  @Format(ProductionPlanningProductionOrderPositionFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningProductionOrderPosition> {
    const productionOrderPosition = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!productionOrderPosition) {
      throw new NotFoundException(
        `ProductionPlanningProductionOrderPosition with id: ${id}, not found`,
      );
    }

    return productionOrderPosition;
  }
}
