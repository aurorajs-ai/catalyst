/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-history.module.yaml
 */
import { AutomationStateMachineHistory } from '@api/graphql.js';
import { AutomationDrizzleStateMachineHistoryRepository } from '@app/automation/state-machine-history/infrastructure/drizzle/automation-drizzle-state-machine-history.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationFindStateMachineHistoryByIdService {
  constructor(private readonly repository: AutomationDrizzleStateMachineHistoryRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationStateMachineHistory> {
    const stateMachineHistory = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    return stateMachineHistory;
  }
}
