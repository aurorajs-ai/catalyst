/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-center.module.yaml
 */
import { ProductionPlanningProductionCenter } from '@api/graphql.js';
import { ProductionPlanningDeleteProductionCenterByIdService } from '@app/production-planning/production-center/application/delete/production-planning-delete-production-center-by-id.service.js';
import { ProductionPlanningFindProductionCenterByIdService } from '@app/production-planning/production-center/application/find/production-planning-find-production-center-by-id.service.js';
import { ProductionPlanningProductionCenterFieldSchema } from '@app/production-planning/production-center/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ProductionPlanningDeleteProductionCenterByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: ProductionPlanningDeleteProductionCenterByIdService,
    private readonly findByIdService: ProductionPlanningFindProductionCenterByIdService,
  ) {}

  @EmitEvent('productionPlanning.productionCenter.deleted')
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

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return productionCenter;
  }
}
