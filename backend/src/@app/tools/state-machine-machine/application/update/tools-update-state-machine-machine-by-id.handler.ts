/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-machine.aurora.yaml
 */
import { ToolsStateMachineMachine, ToolsUpdateStateMachineMachineByIdInput } from '@api/graphql.js';
import { ToolsFindStateMachineMachineByIdService } from '@app/tools/state-machine-machine/application/find/tools-find-state-machine-machine-by-id.service.js';
import { ToolsUpdateStateMachineMachineByIdService } from '@app/tools/state-machine-machine/application/update/tools-update-state-machine-machine-by-id.service.js';
import { ToolsStateMachineMachineFieldSchema } from '@app/tools/state-machine-machine/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsUpdateStateMachineMachineByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: ToolsUpdateStateMachineMachineByIdService,
    private readonly findByIdService: ToolsFindStateMachineMachineByIdService,
  ) {}

  @EmitEvent('tools.stateMachineMachine.updated')
  @ApplySchema({ schema: ToolsStateMachineMachineFieldSchema, operation: 'update' })
  async main(
    payload: ToolsUpdateStateMachineMachineByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsStateMachineMachine> {
    const stateMachineMachine = await this.findByIdService.main(
      payload.id,
      constraint,
      handlerMeta,
    );

    if (!stateMachineMachine) {
      throw new NotFoundException(`ToolsStateMachineMachine with id: ${payload.id}, not found`);
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // cliter/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, stateMachineMachine);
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
