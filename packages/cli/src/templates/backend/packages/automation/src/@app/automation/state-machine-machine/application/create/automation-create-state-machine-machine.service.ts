/**
 * @aurora-catalyst-generated
 * @source cliter/automation/state-machine-machine.aurora.yaml
 */
import { AutomationCreateStateMachineMachineInput } from '@api/graphql.js';
import { AutomationDrizzleStateMachineMachineRepository } from '@app/automation/state-machine-machine/infrastructure/drizzle/automation-drizzle-state-machine-machine.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationCreateStateMachineMachineService {
  constructor(private readonly repository: AutomationDrizzleStateMachineMachineRepository) {}

  async main(
    payload: AutomationCreateStateMachineMachineInput,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
