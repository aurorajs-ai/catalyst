/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-action.module.yaml
 */
import { AutomationRulesEngineAction } from '@api/graphql.js';
import { AutomationFindRulesEngineActionService } from '@app/automation/rules-engine-action/application/find/automation-find-rules-engine-action.service.js';
import { AutomationRulesEngineActionFieldSchema } from '@app/automation/rules-engine-action/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class AutomationFindRulesEngineActionHandler {
  constructor(private readonly findService: AutomationFindRulesEngineActionService) {}

  @Format(AutomationRulesEngineActionFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineAction> {
    const rulesEngineAction = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!rulesEngineAction) {
      throw new NotFoundException(`AutomationRulesEngineAction not found`);
    }

    return rulesEngineAction;
  }
}
