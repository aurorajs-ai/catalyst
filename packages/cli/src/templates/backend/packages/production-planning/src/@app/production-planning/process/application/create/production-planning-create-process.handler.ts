/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/process.aurora.yaml
 */
import { ProductionPlanningCreateProcessInput, ProductionPlanningProcess } from '@api/graphql.js';
import { ProductionPlanningCreateProcessService } from '@app/production-planning/process/application/create/production-planning-create-process.service.js';
import { ProductionPlanningFindProcessByIdService } from '@app/production-planning/process/application/find/production-planning-find-process-by-id.service.js';
import { ProductionPlanningProcessFieldSchema } from '@app/production-planning/process/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ProductionPlanningCreateProcessHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: ProductionPlanningCreateProcessService,
    private readonly findByIdService: ProductionPlanningFindProcessByIdService,
  ) {}

  @EmitEvent('productionPlanning.process.created')
  @ApplySchema({ schema: ProductionPlanningProcessFieldSchema, operation: 'create' })
  async main(
    payload: ProductionPlanningCreateProcessInput,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningProcess> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
