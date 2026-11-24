/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-action.module.yaml
 */
import { AutomationRulesEngineAction } from '@api/graphql.js';
import { AutomationGetRulesEngineActionsService } from '@app/automation/rules-engine-action/application/get/automation-get-rules-engine-actions.service.js';
import { AutomationRulesEngineActionFieldSchema } from '@app/automation/rules-engine-action/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationGetRulesEngineActionsHandler {
  constructor(private readonly getService: AutomationGetRulesEngineActionsService) {}

  @Format(AutomationRulesEngineActionFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineAction[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
