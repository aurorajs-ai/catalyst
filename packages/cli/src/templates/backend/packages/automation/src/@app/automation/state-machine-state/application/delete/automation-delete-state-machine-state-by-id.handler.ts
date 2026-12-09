/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-state.module.yaml
 */
import { AutomationStateMachineState } from '@api/graphql.js';
import { automationStateMachineBadRequest } from '@app/automation/shared/index.js';
import { AutomationDeleteStateMachineStateByIdService } from '@app/automation/state-machine-state/application/delete/automation-delete-state-machine-state-by-id.service.js';
import { AutomationFindStateMachineStateByIdService } from '@app/automation/state-machine-state/application/find/automation-find-state-machine-state-by-id.service.js';
import { AutomationStateMachineStateFieldSchema } from '@app/automation/state-machine-state/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class AutomationDeleteStateMachineStateByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: AutomationDeleteStateMachineStateByIdService,
    private readonly findByIdService: AutomationFindStateMachineStateByIdService,
  ) {}

  @EmitEvent('automation.stateMachineState.deleted')
  @Format(AutomationStateMachineStateFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationStateMachineState> {
    const stateMachineState = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!stateMachineState) {
      throw new NotFoundException(`AutomationStateMachineState with id: ${id}, not found`);
    }

    // #region customizations
    // The consumer's code depends on minimum states, and a machine cannot be left without its
    // initial state (new items would have nowhere to enter). Deletes are physical, so both
    // checks run before any write.
    if (stateMachineState.isMinimum) {
      throw automationStateMachineBadRequest(
        'stateMachineMinimumNotDeletable',
        `The minimum state "${stateMachineState.code}" cannot be deleted`,
        { code: stateMachineState.code },
      );
    }

    if (stateMachineState.isInitial) {
      throw automationStateMachineBadRequest(
        'stateMachineInitialNotDeletable',
        `The initial state "${stateMachineState.code}" cannot be deleted`,
        { code: stateMachineState.code },
      );
    }
    // #endregion

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return stateMachineState;
  }
}
