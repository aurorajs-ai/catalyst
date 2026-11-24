/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-transition.module.yaml
 */
import { AutomationStateMachineTransition } from '@api/graphql.js';
import { AutomationDeleteStateMachineTransitionByIdService } from '@app/automation/state-machine-transition/application/delete/automation-delete-state-machine-transition-by-id.service.js';
import { AutomationFindStateMachineTransitionByIdService } from '@app/automation/state-machine-transition/application/find/automation-find-state-machine-transition-by-id.service.js';
import { AutomationStateMachineTransitionFieldSchema } from '@app/automation/state-machine-transition/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class AutomationDeleteStateMachineTransitionByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: AutomationDeleteStateMachineTransitionByIdService,
    private readonly findByIdService: AutomationFindStateMachineTransitionByIdService,
  ) {}

  @EmitEvent('automation.stateMachineTransition.deleted')
  @Format(AutomationStateMachineTransitionFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationStateMachineTransition> {
    const stateMachineTransition = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!stateMachineTransition) {
      throw new NotFoundException(`AutomationStateMachineTransition with id: ${id}, not found`);
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return stateMachineTransition;
  }
}
