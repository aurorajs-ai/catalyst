/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-history.module.yaml
 */
import { AutomationStateMachineHistory } from '@api/graphql.js';
import { AutomationFindStateMachineHistoryService } from '@app/automation/state-machine-history/application/find/automation-find-state-machine-history.service.js';
import { AutomationStateMachineHistoryFieldSchema } from '@app/automation/state-machine-history/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class AutomationFindStateMachineHistoryHandler {
  constructor(private readonly findService: AutomationFindStateMachineHistoryService) {}

  @Format(AutomationStateMachineHistoryFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationStateMachineHistory> {
    const stateMachineHistory = await this.findService.main(
      queryStatement,
      constraint,
      handlerMeta,
    );

    if (!stateMachineHistory) {
      throw new NotFoundException(`AutomationStateMachineHistory not found`);
    }

    return stateMachineHistory;
  }
}
