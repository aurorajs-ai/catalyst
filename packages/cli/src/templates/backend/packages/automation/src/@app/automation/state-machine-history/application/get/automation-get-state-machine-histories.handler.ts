/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-history.module.yaml
 */
import { AutomationStateMachineHistory } from '@api/graphql.js';
import { AutomationGetStateMachineHistoriesService } from '@app/automation/state-machine-history/application/get/automation-get-state-machine-histories.service.js';
import { AutomationStateMachineHistoryFieldSchema } from '@app/automation/state-machine-history/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationGetStateMachineHistoriesHandler {
  constructor(private readonly getService: AutomationGetStateMachineHistoriesService) {}

  @Format(AutomationStateMachineHistoryFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationStateMachineHistory[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
