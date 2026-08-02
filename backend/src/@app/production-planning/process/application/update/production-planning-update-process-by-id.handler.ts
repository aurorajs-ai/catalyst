/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/process.aurora.yaml
 */
import { ProductionPlanningProcess, ProductionPlanningUpdateProcessByIdInput } from '@api/graphql';
import {
  ProductionPlanningFindProcessByIdService,
  ProductionPlanningUpdateProcessByIdService,
} from '@app/production-planning/process';
import { ProductionPlanningProcessFieldSchema } from '@app/production-planning/process/domain';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ProductionPlanningUpdateProcessByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: ProductionPlanningUpdateProcessByIdService,
    private readonly findByIdService: ProductionPlanningFindProcessByIdService,
  ) {}

  @EmitEvent('productionPlanning.process.updated')
  @ApplySchema(ProductionPlanningProcessFieldSchema)
  async main(
    payload: ProductionPlanningUpdateProcessByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningProcess> {
    const process = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!process) {
      throw new NotFoundException(`ProductionPlanningProcess with id: ${payload.id}, not found`);
    }

    const dataToUpdate = Obj.diffAtomic(payload, process);
    await this.updateByIdService.main(
      {
        ...dataToUpdate,
        id: payload.id,
      },
      constraint,
      handlerMeta,
    );

    return await this.findByIdService.main(payload.id, constraint, handlerMeta);
  }
}
