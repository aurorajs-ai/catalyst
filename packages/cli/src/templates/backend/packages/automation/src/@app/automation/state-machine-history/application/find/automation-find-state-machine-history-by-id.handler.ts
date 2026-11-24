/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-history.module.yaml
 */
import { AutomationStateMachineHistory } from '@api/graphql.js';
import { AutomationFindStateMachineHistoryByIdService } from '@app/automation/state-machine-history/application/find/automation-find-state-machine-history-by-id.service.js';
import { AutomationStateMachineHistoryFieldSchema } from '@app/automation/state-machine-history/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class AutomationFindStateMachineHistoryByIdHandler {
  constructor(private readonly findByIdService: AutomationFindStateMachineHistoryByIdService) {}

  @Format(AutomationStateMachineHistoryFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationStateMachineHistory> {
    const stateMachineHistory = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!stateMachineHistory) {
      throw new NotFoundException(`AutomationStateMachineHistory with id: ${id}, not found`);
    }

    return stateMachineHistory;
  }
}
