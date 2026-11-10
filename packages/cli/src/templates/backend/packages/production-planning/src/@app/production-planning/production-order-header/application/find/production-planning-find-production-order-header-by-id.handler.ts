/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-header.module.yaml
 */
import { ProductionPlanningProductionOrderHeader } from '@api/graphql.js';
import { ProductionPlanningFindProductionOrderHeaderByIdService } from '@app/production-planning/production-order-header/application/find/production-planning-find-production-order-header-by-id.service.js';
import { ProductionPlanningProductionOrderHeaderFieldSchema } from '@app/production-planning/production-order-header/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ProductionPlanningFindProductionOrderHeaderByIdHandler {
  constructor(
    private readonly findByIdService: ProductionPlanningFindProductionOrderHeaderByIdService,
  ) {}

  @Format(ProductionPlanningProductionOrderHeaderFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningProductionOrderHeader> {
    const productionOrderHeader = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!productionOrderHeader) {
      throw new NotFoundException(
        `ProductionPlanningProductionOrderHeader with id: ${id}, not found`,
      );
    }

    return productionOrderHeader;
  }
}
