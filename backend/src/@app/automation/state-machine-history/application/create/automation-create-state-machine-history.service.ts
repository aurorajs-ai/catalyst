/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-history.module.yaml
 */
import { AutomationCreateStateMachineHistoryInput } from '@api/graphql.js';
import { AutomationDrizzleStateMachineHistoryRepository } from '@app/automation/state-machine-history/infrastructure/drizzle/automation-drizzle-state-machine-history.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationCreateStateMachineHistoryService {
  constructor(private readonly repository: AutomationDrizzleStateMachineHistoryRepository) {}

  async main(
    payload: AutomationCreateStateMachineHistoryInput,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
