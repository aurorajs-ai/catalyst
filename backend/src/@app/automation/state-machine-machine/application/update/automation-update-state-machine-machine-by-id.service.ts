/**
 * @aurora-catalyst-generated
 * @source cliter/automation/state-machine-machine.aurora.yaml
 */
import { AutomationUpdateStateMachineMachineByIdInput } from '@api/graphql.js';
import { AutomationDrizzleStateMachineMachineRepository } from '@app/automation/state-machine-machine/infrastructure/drizzle/automation-drizzle-state-machine-machine.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationUpdateStateMachineMachineByIdService {
  constructor(private readonly repository: AutomationDrizzleStateMachineMachineRepository) {}

  async main(
    payload: AutomationUpdateStateMachineMachineByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.updateById(payload, {
      constraint,
      handlerMeta,
      updateByIdOptions: handlerMeta?.repositoryOptions,
    });
  }
}
