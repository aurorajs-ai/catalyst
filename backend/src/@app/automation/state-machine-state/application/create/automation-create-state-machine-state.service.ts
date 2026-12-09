/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-state.module.yaml
 */
import { AutomationDrizzleStateMachineStateRepository } from '@app/automation/state-machine-state/infrastructure/drizzle/automation-drizzle-state-machine-state.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { AutomationCreateStateMachineStatePayload } from '../automation-state-machine-state.payload-types.js';

@Injectable()
export class AutomationCreateStateMachineStateService {
  constructor(private readonly repository: AutomationDrizzleStateMachineStateRepository) {}

  async main(
    payload: AutomationCreateStateMachineStatePayload,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
