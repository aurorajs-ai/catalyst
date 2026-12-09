/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-category.module.yaml
 */
import {
  AutomationStateMachineCategory,
  AutomationUpdateStateMachineCategoryByIdInput,
} from '@api/graphql.js';
import { AutomationFindStateMachineCategoryByIdService } from '@app/automation/state-machine-category/application/find/automation-find-state-machine-category-by-id.service.js';
import { AutomationUpdateStateMachineCategoryByIdService } from '@app/automation/state-machine-category/application/update/automation-update-state-machine-category-by-id.service.js';
import { AutomationStateMachineCategoryFieldSchema } from '@app/automation/state-machine-category/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class AutomationUpdateStateMachineCategoryByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: AutomationUpdateStateMachineCategoryByIdService,
    private readonly findByIdService: AutomationFindStateMachineCategoryByIdService,
  ) {}

  @EmitEvent('automation.stateMachineCategory.updated')
  @ApplySchema({ schema: AutomationStateMachineCategoryFieldSchema, operation: 'update' })
  async main(
    payload: AutomationUpdateStateMachineCategoryByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationStateMachineCategory> {
    const stateMachineCategory = await this.findByIdService.main(
      payload.id,
      constraint,
      handlerMeta,
    );

    if (!stateMachineCategory) {
      throw new NotFoundException(
        `AutomationStateMachineCategory with id: ${payload.id}, not found`,
      );
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // blueprint/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, stateMachineCategory);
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
