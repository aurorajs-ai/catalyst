/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-transition.module.yaml
 */
import { AutomationDrizzleStateMachineTransitionRepository } from '@app/automation/state-machine-transition/infrastructure/drizzle/automation-drizzle-state-machine-transition.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class AutomationDeleteStateMachineTransitionByIdService {
  constructor(private readonly repository: AutomationDrizzleStateMachineTransitionRepository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const stateMachineTransition = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    // The read enforces the caller's scope. The delete targets the REQUESTED key: the row read is
    // never trusted, because a client aggregation in the constraint can shape its values.
    if (!stateMachineTransition)
      throw new NotFoundException('AutomationStateMachineTransition not found');

    await this.repository.deleteById(id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
