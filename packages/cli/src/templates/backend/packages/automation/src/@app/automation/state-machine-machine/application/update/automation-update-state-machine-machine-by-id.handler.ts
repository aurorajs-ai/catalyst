/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-machine.module.yaml
 */
import {
  AutomationStateMachineMachine,
  AutomationUpdateStateMachineMachineByIdInput,
} from '@api/graphql.js';
import { AutomationFindStateMachineMachineByIdService } from '@app/automation/state-machine-machine/application/find/automation-find-state-machine-machine-by-id.service.js';
import { AutomationUpdateStateMachineMachineByIdService } from '@app/automation/state-machine-machine/application/update/automation-update-state-machine-machine-by-id.service.js';
import { AutomationStateMachineMachineFieldSchema } from '@app/automation/state-machine-machine/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class AutomationUpdateStateMachineMachineByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: AutomationUpdateStateMachineMachineByIdService,
    private readonly findByIdService: AutomationFindStateMachineMachineByIdService,
  ) {}

  @EmitEvent('automation.stateMachineMachine.updated')
  @ApplySchema({ schema: AutomationStateMachineMachineFieldSchema, operation: 'update' })
  async main(
    payload: AutomationUpdateStateMachineMachineByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationStateMachineMachine> {
    const stateMachineMachine = await this.findByIdService.main(
      payload.id,
      constraint,
      handlerMeta,
    );

    if (!stateMachineMachine) {
      throw new NotFoundException(
        `AutomationStateMachineMachine with id: ${payload.id}, not found`,
      );
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // blueprint/harness-rules/persistence-integrity.md.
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
