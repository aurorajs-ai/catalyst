/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/process.aurora.yaml
 */
import { ProductionPlanningCreateProcessInput } from '@api/graphql.js';
import { ProductionPlanningCreateProcessesService } from '@app/production-planning/process/application/create/production-planning-create-processes.service.js';
import { ProductionPlanningProcessFieldSchema } from '@app/production-planning/process/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ProductionPlanningCreateProcessesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: ProductionPlanningCreateProcessesService,
  ) {}

  @EmitEvent('productionPlanning.process.created', { returnInputPayload: true })
  @ApplySchema({ schema: ProductionPlanningProcessFieldSchema, operation: 'create' })
  async main(
    payload: ProductionPlanningCreateProcessInput[],
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    await this.createService.main(payload, handlerMeta);

    return true;
  }
}
