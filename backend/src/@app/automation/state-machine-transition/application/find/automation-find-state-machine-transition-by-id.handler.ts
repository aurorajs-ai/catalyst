/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-transition.module.yaml
 */
import { AutomationStateMachineTransition } from '@api/graphql.js';
import { AutomationFindStateMachineTransitionByIdService } from '@app/automation/state-machine-transition/application/find/automation-find-state-machine-transition-by-id.service.js';
import { AutomationStateMachineTransitionFieldSchema } from '@app/automation/state-machine-transition/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class AutomationFindStateMachineTransitionByIdHandler {
  constructor(private readonly findByIdService: AutomationFindStateMachineTransitionByIdService) {}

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

    return stateMachineTransition;
  }
}
