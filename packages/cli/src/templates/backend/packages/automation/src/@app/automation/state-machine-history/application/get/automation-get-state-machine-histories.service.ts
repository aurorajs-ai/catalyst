/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-history.module.yaml
 */
import { AutomationStateMachineHistory } from '@api/graphql.js';
import { AutomationDrizzleStateMachineHistoryRepository } from '@app/automation/state-machine-history/infrastructure/drizzle/automation-drizzle-state-machine-history.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationGetStateMachineHistoriesService {
  constructor(private readonly repository: AutomationDrizzleStateMachineHistoryRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationStateMachineHistory[]> {
    const rows = await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return rows;
  }
}
