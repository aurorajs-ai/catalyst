/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-state.module.yaml
 */
import { AutomationDrizzleStateMachineStateRepository } from '@app/automation/state-machine-state/infrastructure/drizzle/automation-drizzle-state-machine-state.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationDeleteStateMachineStateByIdService {
  constructor(private readonly repository: AutomationDrizzleStateMachineStateRepository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const stateMachineState = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    await this.repository.deleteById(stateMachineState.id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
