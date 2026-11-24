/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-state.module.yaml
 */
import { AutomationDrizzleStateMachineStateRepository } from '@app/automation/state-machine-state/infrastructure/drizzle/automation-drizzle-state-machine-state.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { AutomationUpdateStateMachineStateByIdPayload } from '../automation-state-machine-state.payload-types.js';

@Injectable()
export class AutomationUpdateStateMachineStateByIdService {
  constructor(private readonly repository: AutomationDrizzleStateMachineStateRepository) {}

  async main(
    payload: AutomationUpdateStateMachineStateByIdPayload,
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
