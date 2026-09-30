/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-category.aurora.yaml
 */
import { ToolsCreateStateMachineCategoryInput, ToolsStateMachineCategory } from '@api/graphql.js';
import { ToolsCreateStateMachineCategoryService } from '@app/tools/state-machine-category/application/create/tools-create-state-machine-category.service.js';
import { ToolsFindStateMachineCategoryByIdService } from '@app/tools/state-machine-category/application/find/tools-find-state-machine-category-by-id.service.js';
import { ToolsStateMachineCategoryFieldSchema } from '@app/tools/state-machine-category/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsCreateStateMachineCategoryHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: ToolsCreateStateMachineCategoryService,
    private readonly findByIdService: ToolsFindStateMachineCategoryByIdService,
  ) {}

  @EmitEvent('tools.stateMachineCategory.created')
  @ApplySchema({ schema: ToolsStateMachineCategoryFieldSchema, operation: 'create' })
  async main(
    payload: ToolsCreateStateMachineCategoryInput,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsStateMachineCategory> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
