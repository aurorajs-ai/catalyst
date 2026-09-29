/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-category.aurora.yaml
 */
import {
  ToolsStateMachineCategory,
  ToolsUpdateStateMachineCategoryByIdInput,
} from '@api/graphql.js';
import { ToolsFindStateMachineCategoryByIdService } from '@app/tools/state-machine-category/application/find/tools-find-state-machine-category-by-id.service.js';
import { ToolsUpdateStateMachineCategoryByIdService } from '@app/tools/state-machine-category/application/update/tools-update-state-machine-category-by-id.service.js';
import { ToolsStateMachineCategoryFieldSchema } from '@app/tools/state-machine-category/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsUpdateStateMachineCategoryByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: ToolsUpdateStateMachineCategoryByIdService,
    private readonly findByIdService: ToolsFindStateMachineCategoryByIdService,
  ) {}

  @EmitEvent('tools.stateMachineCategory.updated')
  @ApplySchema({ schema: ToolsStateMachineCategoryFieldSchema, operation: 'update' })
  async main(
    payload: ToolsUpdateStateMachineCategoryByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsStateMachineCategory> {
    const stateMachineCategory = await this.findByIdService.main(
      payload.id,
      constraint,
      handlerMeta,
    );

    if (!stateMachineCategory) {
      throw new NotFoundException(`ToolsStateMachineCategory with id: ${payload.id}, not found`);
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // cliter/harness-rules/persistence-integrity.md.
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
