/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-category.module.yaml
 */
import {
  AutomationCreateStateMachineCategoryInput,
  AutomationStateMachineCategory,
} from '@api/graphql.js';
import { AutomationCreateStateMachineCategoryService } from '@app/automation/state-machine-category/application/create/automation-create-state-machine-category.service.js';
import { AutomationFindStateMachineCategoryByIdService } from '@app/automation/state-machine-category/application/find/automation-find-state-machine-category-by-id.service.js';
import { AutomationStateMachineCategoryFieldSchema } from '@app/automation/state-machine-category/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class AutomationCreateStateMachineCategoryHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: AutomationCreateStateMachineCategoryService,
    private readonly findByIdService: AutomationFindStateMachineCategoryByIdService,
  ) {}

  @EmitEvent('automation.stateMachineCategory.created')
  @ApplySchema({ schema: AutomationStateMachineCategoryFieldSchema, operation: 'create' })
  async main(
    payload: AutomationCreateStateMachineCategoryInput,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationStateMachineCategory> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
