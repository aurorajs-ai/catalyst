/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/process.aurora.yaml
 */
import { ProductionPlanningProcess } from '@api/graphql.js';
import { ProductionPlanningDeleteProcessByIdService } from '@app/production-planning/process/application/delete/production-planning-delete-process-by-id.service.js';
import { ProductionPlanningFindProcessByIdService } from '@app/production-planning/process/application/find/production-planning-find-process-by-id.service.js';
import { ProductionPlanningProcessFieldSchema } from '@app/production-planning/process/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ProductionPlanningDeleteProcessByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: ProductionPlanningDeleteProcessByIdService,
    private readonly findByIdService: ProductionPlanningFindProcessByIdService,
  ) {}

  @EmitEvent('productionPlanning.process.deleted')
  @Format(ProductionPlanningProcessFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningProcess> {
    const process = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!process) {
      throw new NotFoundException(`ProductionPlanningProcess with id: ${id}, not found`);
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return process;
  }
}
